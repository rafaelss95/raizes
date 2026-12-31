import type { Family, FamilyDocument } from '#source/client/family/family-types';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { LoadedEntries } from '#source/client/tree-changes/changes-client';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { storeStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { family, isGuest, isKnownPerson, setFamily } from '#source/client/family/family-store';
import { activeEntries, changedFamily } from '#source/client/tree-changes/changed-family';
import { loadTreeChanges } from '#source/client/tree-changes/changes-client';

const quietWindows = new Set([WindowName.NOTIFICATIONS]);
const SPREAD_TIME_IN_MILLISECONDS = 90_000;
const state: ChangesState = { built: null, savedAt: 0, shownIds: '' };

export function builtFamily(): Family {
  return state.built ?? family();
}

export function changeDocuments(change: DocumentChange): void {
  const changed = (each: Family): Family => ({
    ...each,
    documents: each.documents.map((document) => change(document)),
  });
  state.built = changed(builtFamily());
  setFamily(changed(family()));
}

export async function refreshTree(): Promise<boolean> {
  if (isGuest() || isSpreading()) {
    return false;
  }
  const { entries } = await loadTreeChanges();
  const isReading = [...openWindows().keys()].some((name) => !quietWindows.has(name));
  if (entries == null || isReading || isSpreading() || idsOf(entries) === state.shownIds) {
    return false;
  }
  showEntries(entries);
  return true;
}

export function setBuiltFamily(built: Family, { entries }: KeptEntries): void {
  Object.assign(state, { built, savedAt: 0 });
  keepEntries(entries ?? []);
}

function showEntries(entries: ReadonlyArray<TreeEntry>): void {
  keepEntries(entries);
  if (!isKnownPerson(viewState.selectedId)) {
    viewState.selectedId = null;
  }
  if (!isKnownPerson(viewState.focusedId)) {
    viewState.focusedId = null;
  }
  if (!isKnownPerson(viewState.rootId)) {
    storeStartPerson(family().startPersonId);
  }
  pageAction('syncControls')();
  pageAction('render')(false);
  pageAction('renderPanel')();
  pageAction('updateFiltersBadge')();
}

export function showSavedEntries(entries: ReadonlyArray<TreeEntry>): void {
  state.savedAt = Date.now();
  showEntries(entries);
}

function isSpreading(): boolean {
  return Date.now() - state.savedAt < SPREAD_TIME_IN_MILLISECONDS;
}

function idsOf(entries: ReadonlyArray<TreeEntry>): string {
  return activeEntries(entries)
    .map(({ id }) => id)
    .join(' ');
}

function keepEntries(entries: ReadonlyArray<TreeEntry>): void {
  state.shownIds = idsOf(entries);
  setFamily(changedFamily(builtFamily(), entries));
}

type ChangesState = { built: Family | null; savedAt: number; shownIds: string };

type DocumentChange = (document: FamilyDocument) => FamilyDocument;

type KeptEntries = Partial<LoadedEntries> & Pick<LoadedEntries, 'entries'>;
