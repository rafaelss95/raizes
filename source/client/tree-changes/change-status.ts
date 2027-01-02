import type { TreeEntry } from '#source/client/tree-changes/change-types';
import { pageAction } from '#source/client/app/page-actions';
import { doneText } from '#source/client/texts/tree-changes-texts';
import { markTreeChange } from '#source/client/tree-changes/changes-client';
import { showSavedEntries } from '#source/client/tree-changes/changes-store';

const work = { isBusy: false };

export async function changeStatus(id: string, isUndone: boolean): Promise<StatusAnswer> {
  if (work.isBusy) {
    return null;
  }
  work.isBusy = true;
  const { active, entries, failure } = await markTreeChange(id, isUndone);
  work.isBusy = false;
  if (entries == null) {
    pageAction('showToast')(failure);
    return null;
  }
  showSavedEntries(active);
  pageAction('showToast')(doneText(isUndone));
  return entries;
}

type StatusAnswer = ReadonlyArray<TreeEntry> | null;
