import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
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
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { doneText } from '#source/client/texts/tree-changes-texts';
import { copy } from '#source/copy';
import { failRequests } from '#tests/client/access/fakes/failed-requests';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { showTreeScreen } from '#tests/client/tree-changes/fakes/tree-screen';
import { answered } from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADDED_DOCUMENT_ID,
  childChange,
  godparentsChange,
  proposalText,
} from '#tests/support/sample-proposal';
import { addedPerson } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const READY_COUNT = 2;
const WAITING_TEXT = stateTexts.waiting ?? '';
const FILE_PATTERN = new RegExp(`^(?:${proposalTexts.choose}|${proposalTexts.chooseOther})$`, 'u');

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(async () => {
  await answered(() => pageAction('openProposal')());
  await chooseFile('{}');
  await answered(() => closeWindow(WindowName.PROPOSAL));
});

function addedDocument(): unknown {
  return family().documents.find(({ id }) => id === ADDED_DOCUMENT_ID);
}

async function approve(): Promise<void> {
  await answered(() => approveButton().click());
}

function approveButton(): HTMLElement {
  return screen.getByTestId('approve');
}

function checkboxes(): ReadonlyArray<HTMLElement> {
  return screen.getAllByRole('checkbox');
}

async function chooseFile(text: string): Promise<void> {
  for (const field of screen.queryAllByLabelText(FILE_PATTERN)) {
    await answered(() => {
      fireEvent.change(field, { target: { files: [new File([text], 'proposal.json')] } });
    });
  }
}

async function enterFirstLine(): Promise<void> {
  await answered(() => {
    for (const line of screen.getAllByTestId('line').slice(0, 1)) {
      fireEvent.keyDown(line, { key: 'Enter' });
    }
  });
}

function frameTop(): string {
  return screen.getByTestId('frame').style.top;
}

async function open(store: MemoryStore, email = ADMINISTRATOR_EMAIL): Promise<void> {
  showTreeScreen(email, store);
  await answered(startProposal);
  await answered(() => pageAction('openProposal')());
}

async function openReview(store = memoryStore(), text = proposalText()): Promise<MemoryStore> {
  await open(store);
  await chooseFile(text);
  return store;
}

async function press(name: string, holder = screen.getByRole('dialog')): Promise<void> {
  await answered(() => within(holder).getByRole('button', { name }).click());
}

function shown(): HTMLElement {
  return screen.getByRole('dialog');
}

async function pressFirst(elements: ReadonlyArray<HTMLElement>): Promise<void> {
  await answered(() => elements.at(0)?.click());
}

async function tick(index: number): Promise<void> {
  await answered(() => checkboxes()[index]?.click());
}

async function undoApproval(): Promise<void> {
  const [, undo] = treePageActions.showNotice.mock.lastCall ?? [];
  await answered(() => undo?.());
}

function writeAnswer(text: string): void {
  fireEvent.change(screen.getByRole('textbox', { name: proposalTexts.answerLabel }), {
    target: { value: text },
  });
}

test('approves the document with the new person and undoes everything', async () => {
  await openReview();
  expect(approveButton()).toHaveTextContent(approveText(READY_COUNT));
  await approve();
  expect(findPerson(addedPerson.id)).toMatchObject({ birth: '1931, Ilha', father: 'grandfather' });
  expect(addedDocument()).toMatchObject({
    people: [addedPerson.id, 'grandfather'],
    record: { people: [{}, {}, { name: 'Rita', unread: ['name'] }] },
    title: 'Baptism of Nico',
  });
  expect(openWindows().has(WindowName.PROPOSAL)).toBe(false);
  expect(treePageActions.showNotice).toHaveBeenLastCalledWith(
    approvedText(READY_COUNT),
    expect.any(Function),
  );
  await undoApproval();
  expect(treePageActions.showToast).toHaveBeenLastCalledWith(doneText(true));
  expect(findPerson(addedPerson.id)).toBeNull();
  expect(addedDocument()).toBeUndefined();
});

test('asks for another file after one is approved', async () => {
  await openReview();
  await approve();
  await answered(() => pageAction('openProposal')());
  expect(shown()).toHaveTextContent(proposalTexts.chooseTitle);
});

test('keeps the godparents of a new person', async () => {
  await openReview(memoryStore(), proposalText({ changes: [childChange, godparentsChange] }));
  await approve();
  expect(findPerson(addedPerson.id)?.godparents).toStrictEqual([{ personId: 'aunt' }]);
});

test('leaves the birth waiting while the new person is refused', async () => {
  await openReview();
  await tick(0);
  expect(shown()).toHaveTextContent(WAITING_TEXT);
  const [, birth] = checkboxes();
  expect(birth).toBeDisabled();
  expect(approveButton()).toHaveTextContent(approveText(0));
  await approve();
  expect(findPerson(addedPerson.id)).toBeNull();
  expect(addedDocument()).toMatchObject({ ownerIds: [], people: ['grandfather'] });
});

test('puts the answer to a doubt everywhere, and never invents one', async () => {
  await openReview();
  expect(screen.getByTestId('written')).toHaveTextContent(proposalTexts.unread);
  await press(proposalTexts.write);
  expect(screen.getByRole('textbox')).toHaveFocus();
  writeAnswer('Serra');
  await press(proposalTexts.keepAnswer);
  await tick(READY_COUNT);
  expect(shown()).not.toHaveTextContent(proposalTexts.unread);
  await approve();
  expect(findPerson('grandfather')?.notes).toContain('Friend of Rita Serra');
  expect(addedDocument()).toMatchObject({
    modernText: 'Nico was baptized. The godmother was Rita Serra.',
    record: { people: [{}, {}, { name: 'Rita Serra' }] },
  });
});

test('keeps an answer still open when the document is approved', async () => {
  await openReview();
  await press(proposalTexts.write);
  writeAnswer('Serra');
  await approve();
  expect(addedDocument()).toMatchObject({
    modernText: 'Nico was baptized. The godmother was Rita Serra.',
  });
});

test('takes an answer back', async () => {
  await openReview();
  await press(proposalTexts.write);
  writeAnswer('Serra');
  await press(proposalTexts.keepAnswer);
  expect(screen.getByTestId('written')).toHaveTextContent('Serra');
  await press(proposalTexts.write);
  expect(screen.getByRole('textbox')).toHaveValue('Serra');
  await press(proposalTexts.clearAnswer);
  expect(screen.getByTestId('written')).toHaveTextContent(proposalTexts.unread);
});

test('shows the place of a line, a doubt, a person, and a change on the picture', async () => {
  await openReview();
  await pressFirst(screen.getAllByTestId('line').slice(1));
  expect(frameTop()).toBe('11.43%');
  const marks = screen.getAllByRole('mark').map(({ textContent }) => textContent);
  expect(marks).toStrictEqual(['go', ' born in 1931, godmother Rita ']);
  await answered(() => screen.getByText('Nico', { selector: 'b' }).click());
  const people = within(screen.getByTestId('people'));
  await pressFirst(people.getAllByRole('button', { name: proposalTexts.seeInPicture }));
  expect(frameTop()).toBe('7.14%');
  await press(proposalTexts.seeInPicture, screen.getByTestId('doubts'));
  expect(frameTop()).toBe('11.43%');
  await enterFirstLine();
  expect(frameTop()).toBe('7.14%');
  await press('"born in 1931"');
  expect(frameTop()).toBe('11.43%');
});

test('opens the whole page and comes back to the phrase', async () => {
  await openReview();
  const picture = screen.getByTestId('picture');
  await press(proposalTexts.whole);
  expect(picture).toHaveAttribute('data-view', 'whole');
  await press(proposalTexts.larger);
  expect(picture).toHaveAttribute('data-view', 'large');
  await press(proposalTexts.phrase);
  expect(picture).toHaveAttribute('data-view', 'phrase');
});

test('tells why a file does not open, and takes another', async () => {
  await open(memoryStore());
  await chooseFile('{}');
  expect(screen.getByRole('alert')).toHaveTextContent(proposalProblems.otherFile);
  await chooseFile(proposalText());
  expect(shown()).toHaveTextContent('Baptism of Nico');
});

test('keeps the review for later', async () => {
  await openReview();
  await tick(0);
  await press(proposalTexts.later);
  expect(openWindows().has(WindowName.PROPOSAL)).toBe(false);
  await answered(() => pageAction('openProposal')());
  expect(shown()).toHaveTextContent('Baptism of Nico');
  const [first] = checkboxes();
  expect(first).not.toBeChecked();
});

test('stops at a failure and goes on without repeating anything', async () => {
  const store = await openReview();
  failRequests();
  await approve();
  expect(screen.getByTestId('status')).toHaveTextContent(copy.text.failure);
  expect(approveButton()).toHaveTextContent(proposalTexts.retry);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await approve();
  const keys = [...store.entries.keys()].filter((key) => key.startsWith('tree-change:'));
  expect(keys).toHaveLength(READY_COUNT);
  expect(findPerson(addedPerson.id)).not.toBeNull();
});

test('offers to load again when the role does not come', async () => {
  const store = memoryStore();
  await open(store);
  await answered(() => closeWindow(WindowName.PROPOSAL));
  failRequests();
  await answered(() => pageAction('openProposal')());
  expect(shown()).toHaveTextContent(copy.text.failure);
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await press(suggestionsTexts.retry);
  expect(shown()).toHaveTextContent(proposalTexts.chooseTitle);
});

test('closes for who is not the owner', async () => {
  await open(memoryStore(), RELATIVE_EMAIL);
  expect(openWindows().has(WindowName.PROPOSAL)).toBe(false);
});
