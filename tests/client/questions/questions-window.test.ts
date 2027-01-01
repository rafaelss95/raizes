import { beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { InquiryStepKind, SearchOutcome, SubjectKind } from '#source/client/family/family-types';
import { QuestionSection } from '#source/client/questions/question-section';
import { QuestionTab } from '#source/client/questions/questions-markup';
import { startQuestions } from '#source/client/questions/questions-window';
import { wrongFileKindText } from '#source/client/texts/forms-texts';
import { journalTexts, statusTexts } from '#source/client/texts/journal-texts';
import { questionsTexts, sectionTexts } from '#source/client/texts/questions-texts';
import { INQUIRIES_FILE, SEARCHES_FILE } from '#source/infrastructure/access-rules';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { memoryStore } from '#tests/support/memory-store';
import { questionFamily } from '#tests/support/question-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FUTURE = '2126-01-01T00:00:00Z';
const QUESTION_COUNT = 4;
const copyText = vi.fn<(text: string) => Promise<void>>();
const journalFiles = {
  [INQUIRIES_FILE]: JSON.stringify([
    {
      contacts: [{ email: 'desk@example.test', name: 'Ana' }],
      id: 'harbour',
      institution: 'Harbour Archive',
      nextStep: 'Wait for the clerk',
      personIds: ['grandfather'],
      steps: [{ date: '2026-01-02', kind: InquiryStepKind.SENT }],
      topic: 'Birth of Rui',
    },
  ]),
  [SEARCHES_FILE]: JSON.stringify([
    {
      createdAt: '2026-01-03T12:00:00Z',
      outcome: SearchOutcome.EMPTY,
      personIds: ['grandfather'],
      place: 'Lake parish',
      text: 'Read every page.',
    },
  ]),
};
const paper = new File(['paper'], 'paper.pdf', { type: 'application/pdf' });
const selectAllChildren = vi.fn<(element: unknown) => void>();
const showToast = vi.fn<(text: string) => void>();

async function openAs(email: string, id = '', look: QuestionsLook = {}): Promise<void> {
  const { family = questionFamily(), siteFiles, store = memoryStore() } = look;
  showControlsPage();
  showAddress('');
  setFamily(family);
  serveWorker(email, store, siteFiles);
  registerPageActions({ closeSelects: vi.fn<() => void>(), showToast });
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
  expect(controlsLike({ data: { questionId: anyValue } })).toHaveLength(QUESTION_COUNT);
  expect(controlsLike({ data: { tab: anyValue } })).toHaveLength(Object.values(QuestionTab).length);
  expect(bodyText()).toContain(sectionTexts.parents);
  press({ data: { questionId: 'grandfather' } });
  expect(bodyText()).toContain('Was he a baker?');
  expect(bodyText()).toContain(questionsTexts.whereHint);
  expect(bodyText()).not.toContain(questionsTexts.agentTitle);
  expect(controlsLike({ data: { found: anyValue } })).toHaveLength(0);
  press({ data: { back: anyValue } });
  press({ data: { questionId: 'cousin' } });
  expect(bodyText()).toContain(questionsTexts.withoutClue);
});

test('shows where the search stopped above the places it works out', async () => {
  const searchHint = 'The books of Porto.';
  await openAs(RELATIVE_EMAIL, 'grandfather', { family: questionFamily({ searchHint }) });
  expect(bodyText()).toContain(searchHint);
  expect(bodyText()).toContain(questionsTexts.whereHint);
});

test('gives a guest nothing to review', async () => {
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather', {
    family: { ...questionFamily(), isGuest: true },
    siteFiles: journalFiles,
  });
  expect(bodyText()).toContain('Was he a baker?');
  expect(bodyText()).not.toContain('Harbour Archive');
  expect(controlsLike({ data: { hypothesisId: anyValue } })).toHaveLength(0);
  expect(controlsLike({ data: { copy: anyValue } })).toHaveLength(0);
});

test('opens the questions to a guest who asks for the diary', async () => {
  await openAs(ADMINISTRATOR_EMAIL, QuestionTab.JOURNAL, {
    family: { ...questionFamily(), isGuest: true },
    siteFiles: journalFiles,
  });
  expect(controlsLike({ data: { questionId: anyValue } })).toHaveLength(QUESTION_COUNT);
  expect(openWindows().get(WindowName.QUESTIONS)).toBe('');
});

test('asks again who the reader is after a failure', async () => {
  showControlsPage();
  setFamily(questionFamily());
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  startQuestions();
  await settledAnswers();
  pageAction('openQuestions')('grandfather');
  await settledAnswers();
  expect(controlsLike({ data: { copy: anyValue } })).toHaveLength(0);
  serveWorker(ADMINISTRATOR_EMAIL);
  pageAction('openQuestions')('grandfather');
  await settledAnswers();
  expect(controlsLike({ data: { copy: anyValue } })).not.toHaveLength(0);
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
  pageAction('openQuestions')('grandfather');
  expect(controlsLike({ data: { copy: anyValue } })).not.toHaveLength(0);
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
  press({ data: { element: 'questions-close' } });
  await settledAnswers();
  expect(controlOf('questions-modal').hidden).toBe(true);
  pageAction('openQuestions')('grandfather');
  press({ data: { element: 'questions-close' } });
  await settledAnswers();
  expect(controlOf('questions-modal').hidden).toBe(true);
});

test('copies the prompt, or selects it when the browser refuses', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: copyText } });
  vi.stubGlobal('getSelection', () => ({ selectAllChildren }));
  copyText.mockResolvedValueOnce();
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather');
  press({ data: { copy: anyValue } });
  await settledAnswers();
  expect(copyText).toHaveBeenCalledWith(controlOf('agent-prompt').textContent);
  expect(showToast).toHaveBeenLastCalledWith(questionsTexts.copied);
  copyText.mockRejectedValueOnce(new DOMException('refused'));
  press({ data: { copy: anyValue } });
  await settledAnswers();
  expect(selectAllChildren).toHaveBeenCalledWith(controlOf('agent-prompt'));
  expect(showToast).toHaveBeenLastCalledWith(questionsTexts.copyFailed);
});

test('sends what was found and shows it as waiting', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  press({ data: { tab: QuestionTab.INQUIRIES } });
  expect(bodyText()).toContain(journalTexts.emptyInquiries);
  press({ data: { tab: QuestionTab.OPEN } });
  press({ data: { questionId: 'grandfather' } });
  press({ data: { found: anyValue } });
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
  press({ data: { back: anyValue } });
  press({ data: { tab: QuestionTab.INQUIRIES } });
  expect(controlsLike({ data: { questionId: anyValue } })).toHaveLength(1);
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
  press({ data: { found: anyValue } });
  press({ data: { cancel: anyValue } });
  expect(controlsLike({ data: { element: 'find-form' } })).toHaveLength(0);
  press({ data: { found: anyValue } });
  serveWorker(RELATIVE_EMAIL);
  await send('book 7');
  expect(controlOf('find-hint').classList.contains('error')).toBe(true);
  expect(controlOf('find-note').value).toBe('book 7');
});

test('offers to try again when the finds do not come', async () => {
  const store = memoryStore();
  await openAs(ADMINISTRATOR_EMAIL, '', { store });
  press({ data: { tab: QuestionTab.INQUIRIES } });
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  pageAction('openQuestions')('grandfather');
  await settledAnswers();
  expect(controlsLike({ data: { retry: anyValue } })).toHaveLength(1);
  serveWorker(ADMINISTRATOR_EMAIL);
  press({ data: { retry: anyValue } });
  await settledAnswers();
  expect(controlsLike({ data: { retry: anyValue } })).toHaveLength(0);
});

test('keeps one kind of question and writes it into the address', async () => {
  await openAs(RELATIVE_EMAIL);
  press({ data: { element: 'question-kind-button' } });
  press({ inside: { data: { option: QuestionSection.HYPOTHESES } }, part: 'only' });
  expect(openWindows().get(WindowName.QUESTIONS)).toBe(QuestionSection.HYPOTHESES);
  expect(controlsLike({ data: { questionId: anyValue } }).length).toBeLessThan(QUESTION_COUNT);
  expect(bodyText()).not.toContain(sectionTexts.hypotheses);
  controlLike({ data: { questionId: anyValue } }).fire('click');
  press({ data: { back: anyValue } });
  expect(openWindows().get(WindowName.QUESTIONS)).toBe(QuestionSection.HYPOTHESES);
});

test('opens one kind from the address and ignores a kind with nothing in it', async () => {
  await openAs(RELATIVE_EMAIL, QuestionSection.PARENTS);
  expect(controlsLike({ tag: 'section' })).toHaveLength(0);
  await openAs(RELATIVE_EMAIL, 'nothing');
  expect(controlsLike({ data: { questionId: anyValue } })).toHaveLength(QUESTION_COUNT);
});

test('shows in a question what was tried and opens the request', async () => {
  await openAs(RELATIVE_EMAIL, 'grandfather', { siteFiles: journalFiles });
  expect(bodyText()).toContain('Lake parish');
  press({ data: { inquiryId: 'harbour' } });
  expect(openWindows().get(WindowName.QUESTIONS)).toBe('harbour');
  expect(bodyText()).toContain('Wait for the clerk');
  expect(bodyText()).not.toContain('desk@example.test');
  press({ data: { back: anyValue } });
  expect(openWindows().get(WindowName.QUESTIONS)).toBe(QuestionTab.INQUIRIES);
  expect(bodyText()).toContain(statusTexts.waiting);
});

test('opens a request and the diary from the address', async () => {
  await openAs(ADMINISTRATOR_EMAIL, 'harbour', { siteFiles: journalFiles });
  expect(bodyText()).toContain('desk@example.test');
  await openAs(ADMINISTRATOR_EMAIL, QuestionTab.JOURNAL, { siteFiles: journalFiles });
  expect(bodyText()).toContain('Lake parish');
  expect(openWindows().get(WindowName.QUESTIONS)).toBe(QuestionTab.JOURNAL);
});

test('says that the diary is loading and does not open over a closed window', async () => {
  await openAs(RELATIVE_EMAIL, QuestionTab.JOURNAL, { siteFiles: journalFiles });
  press({ data: { element: 'questions-close' } });
  await settledAnswers();
  showControlsPage();
  startQuestions();
  pageAction('openQuestions')(QuestionTab.JOURNAL);
  expect(bodyText()).toContain(journalTexts.loading);
  press({ data: { element: 'questions-close' } });
  await settledAnswers();
  expect(bodyText()).not.toContain('Lake parish');
});

type QuestionsLook = {
  family?: Family;
  siteFiles?: Readonly<Record<string, string>>;
  store?: ReturnType<typeof memoryStore>;
};
