import { beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import { PROOF_VALUE } from '#source/client/questions/ancestor-proof-markup';
import { QuestionSection } from '#source/client/questions/question-section';
import { startQuestions } from '#source/client/questions/questions-dialog';
import { QuestionTab } from '#source/client/questions/questions-markup';
import { ancestorProofTexts } from '#source/client/texts/ancestor-proof-texts';
import { wrongFileKindText } from '#source/client/texts/forms-texts';
import { questionsTexts, sectionTexts } from '#source/client/texts/questions-texts';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { memoryStore } from '#tests/support/memory-store';
import { questionFamily } from '#tests/support/question-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FUTURE = '2126-01-01T00:00:00Z';
const QUESTION_COUNT = 4;
const copyText = vi.fn<(text: string) => Promise<void>>();
const paper = new File(['paper'], 'paper.pdf', { type: 'application/pdf' });
const selectAllChildren = vi.fn<(element: unknown) => void>();
const showToast = vi.fn<(text: string) => void>();

async function openAs(email: string, id = '', look: QuestionsLook = {}): Promise<void> {
  const { family = questionFamily(), store = memoryStore() } = look;
  showControlsPage();
  showAddress('');
  setFamily(family);
  serveWorker(email, store);
  registerPageActions({ showToast });
  startQuestions();
  await settledAnswers();
  pageAction('openQuestions')(id);
  await settledAnswers();
}

function bodyText(): string {
  return controlOf('questions-body').textContent;
}

function chooseFiles(...files: ReadonlyArray<File>): void {
  const field = controlOf('find-files');
  field.files = files;
  field.fire('change');
}

function press(selector: string): void {
  controlMatching(selector).fire('click');
}

async function send(note: string): Promise<void> {
  controlOf('find-note').value = note;
  controlOf('find-form').requestSubmit();
  await settledAnswers();
}

beforeEach(() => {
  viewState.rootId = 'child';
});

test('shows the questions to the family without what is private', async () => {
  await openAs(RELATIVE_EMAIL);
  expect(controlsMatching('[data-question-id]')).toHaveLength(QUESTION_COUNT);
  expect(controlsMatching('[data-tab]')).toHaveLength(0);
  expect(bodyText()).toContain(sectionTexts.parents);
  press('[data-question-id="grandfather"]');
  expect(bodyText()).toContain('Was he a baker?');
  expect(bodyText()).toContain(questionsTexts.whereHint);
  expect(bodyText()).not.toContain(questionsTexts.agentTitle);
  expect(controlsMatching('[data-found]')).toHaveLength(0);
  press('[data-back]');
  press('[data-question-id="cousin"]');
  expect(bodyText()).toContain(questionsTexts.withoutClue);
});

test('shows where the search stopped above the places it works out', async () => {
  const searchHint = 'The books of Porto.';
  await openAs(RELATIVE_EMAIL, 'grandfather', { family: questionFamily({ searchHint }) });
  expect(bodyText()).toContain(searchHint);
  expect(bodyText()).toContain(questionsTexts.whereHint);
});

test('shows how far the proof goes and comes back from a line that stops', async () => {
  await openAs(RELATIVE_EMAIL);
  press('[data-proof]');
  expect(openWindows().get(WindowName.QUESTIONS)).toBe(PROOF_VALUE);
  expect(bodyText()).toContain(ancestorProofTexts.stops);
  expect(controlOf('questions-head').textContent).toContain(questionsTexts.title);
  press('[data-question-id="elder"]');
  expect(controlOf('questions-head').textContent).toContain(ancestorProofTexts.title);
  press('[data-back]');
  expect(bodyText()).toContain(ancestorProofTexts.stops);
  press('[data-back]');
  expect(controlsMatching('[data-question-id]')).toHaveLength(QUESTION_COUNT);
});

test('opens the proof from the address and the sheet of someone alive from it', async () => {
  const openPerson = vi.fn<(id: string) => void>();
  await openAs(ADMINISTRATOR_EMAIL, PROOF_VALUE);
  registerPageActions({ openPerson });
  expect(bodyText()).toContain(ancestorProofTexts.stops);
  expect(controlsMatching('[data-tab]')).toHaveLength(0);
  press('[data-person-id="mother"]');
  expect(openPerson).toHaveBeenCalledWith('mother');
  expect(controlOf('questions-modal').hidden).toBe(true);
});

test('gives a guest nothing to review', async () => {
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather', {
    family: { ...questionFamily(), isGuest: true },
  });
  expect(bodyText()).toContain('Was he a baker?');
  expect(controlsMatching('.hypothesis-button')).toHaveLength(0);
  expect(controlsMatching('[data-copy]')).toHaveLength(0);
});

test('says to a guest that the proof covers only who has died', async () => {
  await openAs(ADMINISTRATOR_EMAIL, PROOF_VALUE, {
    family: { ...questionFamily(), isGuest: true },
  });
  expect(bodyText()).toContain(ancestorProofTexts.reserved);
  expect(bodyText()).toContain('Entre os falecidos');
  expect(controlsMatching('[data-person-id]')).toHaveLength(0);
});

test('asks again who the reader is after a failure', async () => {
  showControlsPage();
  setFamily(questionFamily());
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  startQuestions();
  await settledAnswers();
  pageAction('openQuestions')();
  await settledAnswers();
  expect(controlsMatching('[data-tab]')).toHaveLength(0);
  serveWorker(ADMINISTRATOR_EMAIL);
  pageAction('openQuestions')();
  await settledAnswers();
  expect(controlsMatching('[data-tab]')).not.toHaveLength(0);
});

test('keeps the role when an older question about it fails late', async () => {
  const late = Promise.withResolvers<Response>();
  showControlsPage();
  setFamily(questionFamily());
  vi.stubGlobal('fetch', () => late.promise);
  startQuestions();
  serveWorker(ADMINISTRATOR_EMAIL);
  pageAction('openQuestions')();
  await settledAnswers();
  late.reject(new TypeError('The network is down.'));
  await settledAnswers();
  pageAction('openQuestions')();
  expect(controlsMatching('[data-tab]')).not.toHaveLength(0);
});

test('says when nothing is missing', async () => {
  const family = { ...questionFamily(), hypotheses: [], people: [] };
  showControlsPage();
  setFamily(family);
  serveWorker(RELATIVE_EMAIL);
  startQuestions();
  pageAction('openQuestions')();
  await settledAnswers();
  expect(bodyText()).toContain(questionsTexts.emptyQuestions);
});

test('stays closed after the close button, in the list and in a question', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  press('[data-element="questions-close"]');
  await settledAnswers();
  expect(controlOf('questions-modal').hidden).toBe(true);
  pageAction('openQuestions')('grandfather');
  press('[data-element="questions-close"]');
  await settledAnswers();
  expect(controlOf('questions-modal').hidden).toBe(true);
});

test('copies the prompt, or selects it when the browser refuses', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: copyText } });
  vi.stubGlobal('getSelection', () => ({ selectAllChildren }));
  copyText.mockResolvedValueOnce();
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather');
  press('[data-copy]');
  await settledAnswers();
  expect(copyText).toHaveBeenCalledWith(controlOf('agent-prompt').textContent);
  expect(showToast).toHaveBeenLastCalledWith(questionsTexts.copied);
  copyText.mockRejectedValueOnce(new DOMException('refused'));
  press('[data-copy]');
  await settledAnswers();
  expect(selectAllChildren).toHaveBeenCalledWith(controlOf('agent-prompt'));
  expect(showToast).toHaveBeenLastCalledWith(questionsTexts.copyFailed);
});

test('sends what was found and shows it as waiting', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  press(`[data-tab="${QuestionTab.WAITING}"]`);
  expect(bodyText()).toContain(questionsTexts.emptyWaiting);
  press(`[data-element="questions-body"] [data-tab="${QuestionTab.OPEN}"]`);
  press('[data-question-id="grandfather"]');
  press('[data-found]');
  await send('');
  expect(controlOf('find-hint').textContent).toBe(questionsTexts.findMissing);
  chooseFiles(new File(['text'], 'notes.txt', { type: 'text/plain' }));
  expect(controlOf('find-hint').textContent).toBe(wrongFileKindText('notes.txt'));
  chooseFiles(paper);
  expect(controlOf('find-file-names').textContent).toBe('paper.pdf');
  await send('book 7');
  expect(showToast).toHaveBeenLastCalledWith(questionsTexts.sent);
  expect(bodyText()).toContain('book 7');
  expect(bodyText()).toContain('paper.pdf');
  press('[data-back]');
  press(`[data-tab="${QuestionTab.WAITING}"]`);
  expect(controlsMatching('[data-question-id]')).toHaveLength(1);
  expect(bodyText()).toContain(questionsTexts.waitingCheck);
});

test('keeps what was found under an older name until the tree has it', async () => {
  const store = memoryStore();
  const find = { branchId: 'old-branch', createdAt: '2026-01-01T00:00:00Z', mensagem: 'book 7' };
  await store.put('research-find:old-branch:1:1', JSON.stringify(find));
  await openAs(ADMINISTRATOR_EMAIL, 'elder', { store });
  expect(bodyText()).toContain('book 7');
  const updates = [
    {
      createdAt: FUTURE,
      id: 'news',
      subject: { id: 'elder', kind: SubjectKind.PERSON },
      title: 'News',
    },
  ];
  await openAs(ADMINISTRATOR_EMAIL, 'elder', { family: { ...questionFamily(), updates }, store });
  expect(bodyText()).not.toContain('book 7');
});

test('goes back from the form and keeps it when the sending fails', async () => {
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather');
  press('[data-found]');
  press('[data-cancel]');
  expect(controlsMatching('[data-element="find-form"]')).toHaveLength(0);
  press('[data-found]');
  serveWorker(RELATIVE_EMAIL);
  await send('book 7');
  expect(controlOf('find-hint').classList.contains('error')).toBe(true);
  expect(controlOf('find-note').value).toBe('book 7');
});

test('offers to try again when the finds do not come', async () => {
  const store = memoryStore();
  await openAs(ADMINISTRATOR_EMAIL, '', { store });
  press(`[data-tab="${QuestionTab.WAITING}"]`);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  pageAction('openQuestions')('grandfather');
  await settledAnswers();
  expect(controlsMatching('[data-retry]')).toHaveLength(1);
  serveWorker(ADMINISTRATOR_EMAIL);
  press('[data-retry]');
  await settledAnswers();
  expect(controlsMatching('[data-retry]')).toHaveLength(0);
});

test('keeps one kind of question and writes it into the address', async () => {
  await openAs(RELATIVE_EMAIL);
  const kind = controlOf('question-kind');
  kind.value = QuestionSection.HYPOTHESES;
  kind.fire('change');
  expect(openWindows().get(WindowName.QUESTIONS)).toBe(QuestionSection.HYPOTHESES);
  expect(controlsMatching('[data-question-id]').length).toBeLessThan(QUESTION_COUNT);
  expect(bodyText()).not.toContain(sectionTexts.hypotheses);
  controlMatching('[data-question-id]').fire('click');
  press('[data-back]');
  expect(openWindows().get(WindowName.QUESTIONS)).toBe(QuestionSection.HYPOTHESES);
});

test('opens one kind from the address and ignores a kind with nothing in it', async () => {
  await openAs(RELATIVE_EMAIL, QuestionSection.PARENTS);
  expect(controlsMatching('.question-section')).toHaveLength(0);
  await openAs(RELATIVE_EMAIL, 'nothing');
  expect(controlsMatching('[data-question-id]')).toHaveLength(QUESTION_COUNT);
});

type QuestionsLook = { family?: Family; store?: ReturnType<typeof memoryStore> };
