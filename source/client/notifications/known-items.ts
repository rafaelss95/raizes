import { family } from '#source/client/family/family-store';
import {
  earlierNewsIds,
  hasReadMark,
  isRead,
  markListRead,
} from '#source/client/notifications/notification-store';

export enum ItemList {
  DOCUMENTS = 'documents',
  PEOPLE = 'people',
}

const itemLists = Object.values(ItemList);
const prefixes = { [ItemList.DOCUMENTS]: 'paper-', [ItemList.PEOPLE]: 'known-' } satisfies Record<
  ItemList,
  string
>;

export async function keepFirstVisit(): Promise<void> {
  const isFirst = itemLists.every((list) => !hasReadMark(prefixes[list]));
  const marks = [
    itemLists.flatMap((list) => (hasReadMark(prefixes[list]) ? [] : marksOf(list))),
    isFirst ? earlierNewsIds() : [],
  ].flat();
  if (marks.length > 0) {
    await markListRead(marks);
  }
}

export function knownMark(list: ItemList, id: string): string {
  return `${prefixes[list]}${id}`;
}

export function newIds(list: ItemList): ReadonlySet<string> {
  const items = hasReadMark(prefixes[list]) ? family()[list] : [];
  return new Set(items.flatMap(({ id }) => (isRead(knownMark(list, id)) ? [] : [id])));
}

export function newMarks(): ReadonlyArray<string> {
  return itemLists.flatMap((list) => [...newIds(list)].map((id) => knownMark(list, id)));
}

function marksOf(list: ItemList): ReadonlyArray<string> {
  return family()[list].map(({ id }) => knownMark(list, id));
}
