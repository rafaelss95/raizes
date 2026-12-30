import type { TreeChange, TreeEntry } from '#source/client/tree-changes/change-types';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { callApi, jsonOptions, listAt } from '#source/client/app/api-client';
import { treeEntryOrNull } from '#source/client/tree-changes/read-change';
import { AccessKind } from '#source/infrastructure/access-kind';
import {
  TREE_CHANGES_PATH,
  TREE_HISTORY_PATH,
  wireFields,
} from '#source/infrastructure/wire-format';

const START_WAIT_IN_MILLISECONDS = 4000;

export function loadFamilyChanges(): Promise<LoadedEntries> {
  const isGuestPage = document.documentElement.dataset.access === AccessKind.GUEST;
  return isGuestPage ? Promise.resolve({ entries: [], failure: null }) : loadTreeChanges();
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
  return failure == null
    ? {
        entries: listAt(body, 'entries').flatMap((entry) => treeEntryOrNull(entry) ?? []),
        failure: null,
      }
    : { entries: null, failure };
}

type FailedEntries = { entries: null; failure: string };

export type LoadedEntries = FailedEntries | ReadEntries;

type ReadEntries = { entries: ReadonlyArray<TreeEntry>; failure: null };

export type SentChange = { change: TreeChange; id: string; message: string; suggestionId: string };
