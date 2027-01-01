import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { WeekSection } from '#source/client/week-summary/week-markup';
import type { ShownWeek } from '#source/client/week-summary/week-summary-client';
import { loadRole } from '#source/client/access/access-client';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement, ignoreFailure } from '#source/client/controls/elements';
import { waitingHtml } from '#source/client/dialogs/loading';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { brazilianDay } from '#source/client/family-dates/brazilian-day';
import { elementOf } from '#source/client/page/dom';
import { retryHtml } from '#source/client/suggestions/suggestions-markup';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { weekSummaryTexts, weekText } from '#source/client/texts/week-summary-texts';
import { loadTreeHistory } from '#source/client/tree-changes/changes-client';
import { weekHtml } from '#source/client/week-summary/week-markup';
import { addedRows, noticeRows, waitingRows } from '#source/client/week-summary/week-rows';
import { loadWeekSummary } from '#source/client/week-summary/week-summary-client';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

const alertsTarget = { name: WindowName.ALERTS, value: '' };
const failuresTarget = { name: WindowName.FAILURES, value: '' };
const sheet = { element: 'week-summary-modal', name: WindowName.WEEK_SUMMARY };

export function startWeekSummary(): void {
  registerPageActions({ openWeekSummary });
  startSheet(sheet, openWeekSummary);
  bodyElement().addEventListener('click', (event) => {
    pressButton(closestElement(event, 'button')?.dataset ?? {});
  });
}

function bodyElement(): HTMLElement {
  return elementOf('week-summary-body', HTMLElement);
}

async function load(): Promise<void> {
  const { failure: roleFailure, profile } = await loadRole();
  if (roleFailure == null && !isOwnerProfile(profile)) {
    closeSheet(sheet);
    return;
  }
  const [{ failure, week }, history] = await Promise.all([loadWeekSummary(), loadTreeHistory()]);
  if (!isSheetOpen(sheet)) {
    return;
  }
  bodyElement().innerHTML =
    week == null || history.entries == null
      ? retryHtml(failure ?? history.failure ?? '')
      : weekHtml(periodOf(week), sectionsOf(week, history.entries), new Date());
}

function openWeekSummary(): void {
  showSheet(sheet);
  bodyElement().innerHTML = waitingHtml(loadingTexts.weekSummary);
  load().catch(ignoreFailure);
}

function periodOf({ end, start }: ShownWeek): string {
  const [first, last] = [start, end].map((text) => instantOrNull(text));
  return first == null || last == null ? '' : weekText(brazilianDay(first), brazilianDay(last));
}

function pressButton({ retry, target, targetValue = '' }: DOMStringMap): void {
  if (retry != null) {
    openWeekSummary();
    return;
  }
  const name = Object.values(WindowName).find((each) => each === target);
  if (target == null) {
    return;
  }
  closeSheet(sheet);
  if (name == null) {
    pageAction('openPerson')(targetValue);
  } else {
    showWindow(name, targetValue);
  }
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
