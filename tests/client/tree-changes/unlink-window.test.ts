import { beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { pageAction } from '#source/client/app/page-actions';
import { startDiscardConfirmation } from '#source/client/dialogs/discard-confirmation';
import { findPerson } from '#source/client/family/family-store';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { startHistory } from '#source/client/tree-changes/history-dialog';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, press } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { memoryStore } from '#tests/support/memory-store';
import { familyOfLines, probableParents } from '#tests/support/unlinked-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const EVERYONE_ABOVE = 4;
const REASON = 'Outro batismo';

beforeEach(() => {
  vi.clearAllMocks();
});

async function open(personId: string, email = ADMINISTRATOR_EMAIL): Promise<MemoryStore> {
  const store = memoryStore();
  showTreePage(email, store);
  const lines = {
    child: ['father', 'mother'],
    father: ['old-father', 'old-mother'],
    side: ['old-father', 'other'],
  };
  const built = familyOfLines(lines, { father: probableParents, side: probableParents });
  setBuiltFamily(built, { entries: [] });
  startDiscardConfirmation();
  startHistory();
  startUnlink();
  pageAction('openUnlink')(personId);
  await settledAnswers();
  return store;
}

function outcome(): string {
  return controlOf('unlink-outcome').textContent;
}

async function send(reason: string): Promise<void> {
  controlOf('unlink-reason').value = reason;
  controlOf('unlink-form').requestSubmit();
  await settledAnswers();
}

test('shows who leaves before anything changes, for each choice', async () => {
  await open('father');
  expect(outcome()).toContain(unlinkTexts.leave(EVERYONE_ABOVE));
  expect(outcome()).toContain('Name of old-father');
  controlOf('unlink-choice').value = 'old-mother';
  controlOf('unlink-choice').fire('change');
  expect(outcome()).toContain(unlinkTexts.leave(1));
  expect(outcome()).not.toContain('Name of old-father');
  expect(findPerson('old-mother')).not.toBeNull();
});

test('asks for the reason, takes the people out, and brings them back from the history', async () => {
  await open('father');
  await send(' ');
  expect(controlOf('unlink-status').textContent).toBe(unlinkTexts.reasonMissing);
  await send(REASON);
  expect(findPerson('old-father')).toBeNull();
  expect(controlOf('unlink-modal').hidden).toBe(true);
  expect(treePageActions.openPerson).toHaveBeenLastCalledWith('father');
  pageAction('openHistory')();
  await settledAnswers();
  const text = controlOf('history-body').textContent;
  expect(text).toContain(REASON);
  expect(text).toContain('Name of old-father e Name of old-mother');
  expect(text).toContain(unlinkTexts.leftWith(EVERYONE_ABOVE));
  press({ data: { change: anyValue } });
  await settledAnswers();
  expect(controlOf('history-body').textContent).toContain(treeChangesTexts.undone);
  expect(findPerson('old-father')).not.toBeNull();
  expect(findPerson('father')?.father).toBe('old-father');
});

test('does not open the sheet of a person who left', async () => {
  await open('side');
  await send(REASON);
  expect(findPerson('side')).toBeNull();
  expect(treePageActions.openPerson).not.toHaveBeenCalled();
});

test('keeps the window and the reason when the change is not saved', async () => {
  const store = await open('father');
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  await send(REASON);
  expect(controlOf('unlink-status').textContent).toBe(copy.text.failure);
  expect(controlOf('unlink-reason').value).toBe(REASON);
  press({ data: { cancel: anyValue } });
  expect(controlOf('unlink-modal').hidden).toBe(false);
  press({ data: { element: 'confirm-discard' } });
  expect(controlOf('unlink-modal').hidden).toBe(true);
  pageAction('openUnlink')('father');
  await settledAnswers();
  expect(controlOf('unlink-body').textContent).toContain(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  press({ data: { retry: anyValue } });
  await settledAnswers();
  press({ data: { cancel: anyValue } });
  expect(controlOf('unlink-modal').hidden).toBe(true);
});

test('says when nothing is probable, and closes for who cannot change the tree', async () => {
  await open('child');
  expect(controlOf('unlink-body').textContent).toContain(unlinkTexts.settled);
  await open('father', RELATIVE_EMAIL);
  expect(controlOf('unlink-modal').hidden).toBe(true);
});
