import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { WeekRow } from '#source/client/week-summary/week-rows';
import type { ShownWeek } from '#source/client/week-summary/week-summary-client';
import { loadRole } from '#source/client/access/access-client';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { Store } from '#source/client/app/store';
import { brazilianDay } from '#source/client/family-dates/brazilian-day';
import { weekSummaryTexts, weekText } from '#source/client/texts/week-summary-texts';
import { loadTreeHistory } from '#source/client/tree-changes/changes-client';
import { addedRows, noticeRows, waitingRows } from '#source/client/week-summary/week-rows';
import { loadWeekSummary } from '#source/client/week-summary/week-summary-client';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

const alertsTarget = { name: WindowName.ALERTS, value: '' };
const failuresTarget = { name: WindowName.FAILURES, value: '' };
export const weekStore = new Store<LoadedWeek | null>(null);

export async function readWeek(): Promise<void> {
  weekStore.change(null);
  const { failure: roleFailure, profile } = await loadRole();
  if (roleFailure == null && !isOwnerProfile(profile)) {
    closeWindow(WindowName.WEEK_SUMMARY);
    return;
  }
  const [{ failure, week }, history] = await Promise.all([loadWeekSummary(), loadTreeHistory()]);
  weekStore.change(
    week == null || history.entries == null
      ? { failure: failure ?? history.failure ?? '' }
      : { failure: null, period: periodOf(week), sections: sectionsOf(week, history.entries) },
  );
}

function periodOf({ end, start }: ShownWeek): string {
  const [first, last] = [start, end].map((text) => instantOrNull(text));
  return first == null || last == null ? '' : weekText(brazilianDay(first), brazilianDay(last));
}

function sectionsOf(
  week: ShownWeek,
  entries: ReadonlyArray<TreeEntry>,
): ReadonlyArray<WeekSection> {
  const { added, broken, noneAdded, noneBroken, noneWaiting, strange, waiting } = weekSummaryTexts;
  const strangeRows = noticeRows(week.strange, alertsTarget);
  return [
    { absence: noneWaiting, rows: waitingRows(week), title: waiting },
    { absence: noneBroken, rows: noticeRows(week.broken, failuresTarget), title: broken },
    ...(strangeRows.length === 0 ? [] : [{ absence: '', rows: strangeRows, title: strange }]),
    { absence: noneAdded, rows: addedRows(week, entries), title: added },
  ];
}

type FailedWeek = { failure: string };

type LoadedWeek = FailedWeek | ReadWeek;

type ReadWeek = { failure: null; period: string; sections: ReadonlyArray<WeekSection> };

export type WeekSection = { absence: string; rows: ReadonlyArray<WeekRow>; title: string };
