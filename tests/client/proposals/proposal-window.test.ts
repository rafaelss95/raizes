import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { pageAction } from '#source/client/app/page-actions';
import { family, findPerson } from '#source/client/family/family-store';
import { startProposal } from '#source/client/proposals/proposal-window';
import {
  approvedText,
  approveText,
  proposalProblems,
  proposalTexts,
  stateTexts,
} from '#source/client/texts/proposal-texts';
import { doneText } from '#source/client/texts/tree-changes-texts';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADDED_DOCUMENT_ID,
  childChange,
  godparentsChange,
  proposalText,
} from '#tests/support/sample-proposal';
import { addedPerson } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const approve = { data: { element: 'proposal-approve' } };
const answerForm = { data: { answerForm: anyValue } };
const firstLine = { data: { line: '0' } };
const frame = { data: { element: 'proposal-frame' } };
const READY_COUNT = 2;

function approveLabel(): string {
  return controlOf('proposal-approve').textContent;
}

function bodyText(): string {
  return controlOf('proposal-body').textContent;
}

async function choose(text: string): Promise<void> {
  const field = controlOf('proposal-file');
  field.type = 'file';
  Object.assign(field, { files: [new File([text], 'proposal.json')] });
  field.fire('change');
  await settledAnswers();
}

function addedDocument(): unknown {
  return family().documents.find(({ id }) => id === ADDED_DOCUMENT_ID);
}

async function open(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<void> {
  showTreePage(email, store);
  startProposal();
  pageAction('openProposal')();
  await settledAnswers();
}

function tick(index: number, isChecked: boolean): void {
  const box = controlLike({ data: { proposed: String(index) } });
  Object.assign(box, { checked: isChecked });
  box.fire('change');
}

function undoNotice(): void {
  const [, undo] = treePageActions.showNotice.mock.lastCall ?? [];
  undo?.();
}

test('approves the document with the new person and undoes everything', async () => {
  await open(memoryStore());
  await choose(proposalText());
  expect(approveLabel()).toBe(approveText(READY_COUNT));
  press(approve);
  await settledAnswers();
  expect(findPerson(addedPerson.id)).toMatchObject({ birth: '1931, Ilha', father: 'grandfather' });
  expect(addedDocument()).toMatchObject({
    people: [addedPerson.id, 'grandfather'],
    record: { people: [{}, {}, { name: 'Rita', unread: ['name'] }] },
    title: 'Baptism of Nico',
  });
  expect(controlOf('proposal-modal').hidden).toBe(true);
  expect(treePageActions.showNotice).toHaveBeenLastCalledWith(
    approvedText(READY_COUNT),
    expect.any(Function),
  );
  undoNotice();
  await settledAnswers();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(doneText(true));
  expect(findPerson(addedPerson.id)).toBeNull();
  expect(addedDocument()).toBeUndefined();
});

test('keeps the godparents of a new person', async () => {
  await open(memoryStore());
  await choose(proposalText({ changes: [childChange, godparentsChange] }));
  press(approve);
  await settledAnswers();
  expect(findPerson(addedPerson.id)?.godparents).toStrictEqual([{ personId: 'aunt' }]);
});

test('leaves the birth waiting while the new person is refused', async () => {
  await open(memoryStore());
  await choose(proposalText());
  tick(0, false);
  expect(bodyText()).toContain(stateTexts.waiting);
  expect(approveLabel()).toBe(approveText(0));
  press(approve);
  await settledAnswers();
  expect(findPerson(addedPerson.id)).toBeNull();
  expect(addedDocument()).toMatchObject({ ownerIds: [], people: ['grandfather'] });
});

test('puts the answer to a doubt everywhere, and never invents one', async () => {
  await open(memoryStore());
  await choose(proposalText());
  expect(controlOf('proposal-part-written').textContent).toContain(proposalTexts.unread);
  press({ data: { write: anyValue } });
  controlOf('proposal-answer').value = 'Serra';
  controlLike(answerForm).fire('submit');
  tick(READY_COUNT, true);
  expect(bodyText()).not.toContain(proposalTexts.unread);
  press(approve);
  await settledAnswers();
  expect(findPerson('grandfather')?.notes).toContain('Friend of Rita Serra');
  expect(addedDocument()).toMatchObject({
    modernText: 'Nico was baptized. The godmother was Rita Serra.',
    record: { people: [{}, {}, { name: 'Rita Serra' }] },
  });
});

test('takes an answer back', async () => {
  await open(memoryStore());
  await choose(proposalText());
  press({ data: { write: anyValue } });
  controlOf('proposal-answer').value = 'Serra';
  controlLike(answerForm).fire('submit');
  press({ data: { write: anyValue } });
  press({ data: { clearAnswer: anyValue } });
  expect(controlOf('proposal-part-written').textContent).toContain(proposalTexts.unread);
});

test('shows the place of a line, a doubt, a person, and a change on the picture', async () => {
  await open(memoryStore());
  await choose(proposalText());
  const places = [
    { data: { line: '1' } },
    { data: { doubtPlace: anyValue } },
    { data: { personPlace: '0' } },
    { data: { changePlace: '1' } },
  ];
  const styles = places.map((place) => {
    press(place);
    return controlLike(frame).getAttribute('style');
  });
  const [second, doubt, person, birth] = styles;
  expect(second).toContain('top:11.43%');
  expect(doubt).toBe(second);
  expect(person).toContain('top:7.14%');
  expect(birth).toBe(second);
  controlLike(firstLine).fire('keydown', { key: 'Enter' });
  expect(controlLike(frame).getAttribute('style')).toBe(person);
});

test('opens the whole page and comes back to the phrase', async () => {
  await open(memoryStore());
  await choose(proposalText());
  for (const view of ['whole', 'large', 'phrase']) {
    press({ data: { pictureView: view } });
    expect(controlOf('proposal-picture').dataset.view).toBe(view);
  }
});

test('tells why a file does not open, and takes another', async () => {
  await open(memoryStore());
  await choose('{}');
  expect(bodyText()).toContain(proposalProblems.otherFile);
  await choose(proposalText());
  expect(bodyText()).toContain('Baptism of Nico');
});

test('keeps the review for later', async () => {
  await open(memoryStore());
  await choose(proposalText());
  press({ data: { later: anyValue } });
  expect(controlOf('proposal-modal').hidden).toBe(true);
  pageAction('openProposal')();
  await settledAnswers();
  expect(bodyText()).toContain('Baptism of Nico');
  await choose('{}');
});

test('stops at a failure and goes on without repeating anything', async () => {
  const store = memoryStore();
  await open(store);
  await choose(proposalText());
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  press(approve);
  await settledAnswers();
  expect(controlOf('proposal-status').textContent).toBe(copy.text.failure);
  expect(approveLabel()).toBe(proposalTexts.retry);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  press(approve);
  await settledAnswers();
  const keys = [...store.entries.keys()].filter((key) => key.startsWith('tree-change:'));
  expect(keys).toHaveLength(READY_COUNT);
  expect(findPerson(addedPerson.id)).not.toBeNull();
});

test('closes for who is not the owner', async () => {
  await open(memoryStore(), RELATIVE_EMAIL);
  expect(controlOf('proposal-modal').hidden).toBe(true);
  expect(controlsLike({ data: { element: 'proposal-file' } })).toHaveLength(0);
});
