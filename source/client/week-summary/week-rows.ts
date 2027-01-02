import type { FamilyUpdate } from '#source/client/family/family-types';
import type { NotificationTarget } from '#source/client/notifications/notification-store';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { ShownNotice, ShownWeek } from '#source/client/week-summary/week-summary-client';
import { WindowName } from '#source/client/app/open-windows';
import { family, isKnownPerson } from '#source/client/family/family-store';
import { PERSON_TARGET, targetOf } from '#source/client/notifications/notification-store';
import { waitingTitle, weekSummaryTexts } from '#source/client/texts/week-summary-texts';
import { TREE_CHANGE_UPDATE_PREFIX } from '#source/client/tree-changes/changed-family';
import { builtFamily } from '#source/client/tree-changes/changes-store';
import { historyRows } from '#source/client/tree-changes/history-rows';

export function addedRows(
  { addedIds }: ShownWeek,
  entries: ReadonlyArray<TreeEntry>,
): ReadonlyArray<WeekRow> {
  const wanted = new Set(addedIds);
  const changes = historyRows(builtFamily(), entries, null).map(
    ({ createdAt, id, personId, title }) => ({
      createdAt,
      detail: '',
      id: `${TREE_CHANGE_UPDATE_PREFIX}${id}`,
      target: personTarget(personId),
      title,
    }),
  );
  const changeIds = new Set(changes.map(({ id }) => id));
  const updates = (family().updates ?? []).filter(({ id }) => !changeIds.has(id));
  return [changes, updates.map((update) => updateRow(update))]
    .flat()
    .filter(({ id }) => wanted.has(id))
    .toSorted((one, other) => other.createdAt.localeCompare(one.createdAt));
}

export function noticeRows(
  notices: ReadonlyArray<ShownNotice>,
  target: NotificationTarget | null,
): ReadonlyArray<WeekRow> {
  return notices.map((notice) => ({ ...notice, detail: '', target }));
}

export function waitingRows({ waiting }: ShownWeek): ReadonlyArray<WeekRow> {
  return waiting.map(({ authorName, createdAt, id, isApproved, subject }) => ({
    createdAt,
    detail: isApproved ? weekSummaryTexts.approved : weekSummaryTexts.pending,
    id,
    target: { name: WindowName.SUGGESTIONS, value: id },
    title: waitingTitle(authorName, subject),
  }));
}

function personTarget(personId: string | null): NotificationTarget | null {
  return isKnownPerson(personId) ? { name: PERSON_TARGET, value: personId } : null;
}

function updateRow(update: FamilyUpdate): WeekRow {
  const { createdAt, detail = '', id, title } = update;
  return { createdAt, detail, id, target: targetOf(update), title };
}

export type WeekRow = {
  createdAt: string;
  detail: string;
  id: string;
  target: NotificationTarget | null;
  title: string;
};
