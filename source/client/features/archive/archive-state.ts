import type { ArchiveList } from '#source/client/archive/archive-fields';
import type { ArchiveFilter } from '#source/client/archive/archive-filter';
import type { ArchiveSection } from '#source/client/archive/archive-items';
import { archiveLists } from '#source/client/archive/archive-fields';
import { archiveFilterFrom, archiveFilterValue } from '#source/client/archive/archive-filter';
import { archiveItems, archiveSections } from '#source/client/archive/archive-items';
import { newDocuments } from '#source/client/family/new-items';

export function filteredState(state: ArchiveState, changes: Partial<ArchiveFilter>): ArchiveState {
  const filter = { ...state.filter, ...changes };
  return { ...state, filter, value: archiveFilterValue(filter) };
}

export function isWholeList({ filter, query }: ArchiveState): boolean {
  return query.trim().length === 0 && filter.ids == null && archiveFilterValue(filter).length === 0;
}

export function listKeyOf({ filter, query, value }: ArchiveState): string {
  return [value, filter.ids ?? [], query].flat().join(' ');
}

export function openedState(value: string): ArchiveState {
  newDocuments.refresh();
  return {
    filter: archiveFilterFrom(value),
    lists: archiveLists(),
    query: '',
    sections: archiveSections(archiveItems()),
    value,
  };
}

export type ArchiveState = {
  filter: ArchiveFilter;
  lists: ReadonlyArray<ArchiveList>;
  query: string;
  sections: ReadonlyArray<ArchiveSection>;
  value: string;
};
