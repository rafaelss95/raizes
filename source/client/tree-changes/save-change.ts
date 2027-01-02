import type { TreeChange } from '#source/client/tree-changes/change-types';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { findPerson } from '#source/client/family/family-store';
import { changeTitle } from '#source/client/texts/tree-news-texts';
import { changeStatus } from '#source/client/tree-changes/change-status';
import { subjectOf } from '#source/client/tree-changes/changed-family';
import { sendTreeChange } from '#source/client/tree-changes/changes-client';
import { showSavedEntries } from '#source/client/tree-changes/changes-store';

const sent: SentText = { id: '', text: '' };

export async function saveTreeChange(
  change: TreeChange,
  { note, suggestionId }: SavedNote,
): Promise<string | null> {
  const text = JSON.stringify(change);
  if (sent.text !== text) {
    Object.assign(sent, { id: crypto.randomUUID(), text });
  }
  const { id } = sent;
  const { active, failure } = await sendTreeChange({ change, id, message: note, suggestionId });
  if (active == null) {
    return failure;
  }
  forgetSentChange();
  showSavedEntries(active);
  const personId = subjectOf(change);
  const title = changeTitle(change, findPerson(personId)?.name ?? '');
  pageAction('showNotice')(title, () => {
    changeStatus(id, true).catch(ignoreFailure);
  });
  return null;
}

export function forgetSentChange(): void {
  Object.assign(sent, { id: '', text: '' });
}

type SavedNote = { note: string; suggestionId: string };

type SentText = { id: string; text: string };
