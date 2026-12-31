import type { TreeChange, TreeEntry } from '#source/client/tree-changes/change-types';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { callApi, jsonOptions, listAt } from '#source/client/app/api-client';
import { isGuestPage } from '#source/client/app/guest-page';
import { treeEntryOrNull } from '#source/client/tree-changes/read-change';
import { isRecord } from '#source/infrastructure/json-values';
import {
  TREE_CHANGES_PATH,
  TREE_HISTORY_PATH,
  wireFields,
} from '#source/infrastructure/wire-format';

const START_WAIT_IN_MILLISECONDS = 4000;

export function loadFamilyChanges(): Promise<LoadedEntries> {
  return isGuestPage()
    ? Promise.resolve({ active: [], entries: [], failure: null })
    : loadTreeChanges();
}

export function loadTreeChanges(): Promise<LoadedEntries> {
  const signal = AbortSignal.timeout(START_WAIT_IN_MILLISECONDS);
  return entriesFrom(TREE_CHANGES_PATH, { signal });
}

export function loadTreeHistory(): Promise<LoadedEntries> {
  return entriesFrom(TREE_HISTORY_PATH);
}

export function markTreeChange(id: string, isUndone: boolean): Promise<LoadedEntries> {
  return entriesFrom(`${TREE_CHANGES_PATH}/${id}`, jsonOptions('PATCH', { isUndone }));
}

export function sendTreeChange({
  change,
  id,
  message,
  suggestionId,
}: SentChange): Promise<LoadedEntries> {
  const fields: JsonRecord = { change, id, suggestionId, [wireFields.message]: message };
  return entriesFrom(TREE_CHANGES_PATH, jsonOptions('POST', fields));
}

async function entriesFrom(path: string, options: RequestInit = {}): Promise<LoadedEntries> {
  const { body, failure } = await callApi(path, options);
  if (failure != null) {
    return { active: null, entries: null, failure };
  }
  const entries = readEntries(body, 'entries');
  const isSaved = isRecord(body) && 'active' in body;
  return { active: isSaved ? readEntries(body, 'active') : entries, entries, failure };
}

function readEntries(body: unknown, key: string): ReadonlyArray<TreeEntry> {
  return listAt(body, key).flatMap((entry) => treeEntryOrNull(entry) ?? []);
}

type FailedEntries = { active: null; entries: null; failure: string };

export type LoadedEntries = FailedEntries | ReadEntries;

type ReadEntries = {
  active: ReadonlyArray<TreeEntry>;
  entries: ReadonlyArray<TreeEntry>;
  failure: null;
};

export type SentChange = { change: TreeChange; id: string; message: string; suggestionId: string };
