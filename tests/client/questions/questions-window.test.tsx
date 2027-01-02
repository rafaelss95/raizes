import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { InquiryStepKind, SearchOutcome, SubjectKind } from '#source/client/family/family-types';
import { QuestionSection } from '#source/client/questions/question-section';
import { QuestionTab, questionTabs } from '#source/client/questions/question-tab';
import { startQuestions } from '#source/client/questions/questions-window';
import { returnToQuestion } from '#source/client/questions/returned-hypothesis';
import { commonTexts } from '#source/client/texts/common-texts';
import { wrongFileKindText } from '#source/client/texts/forms-texts';
import { journalTexts, statusTexts } from '#source/client/texts/journal-texts';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { questionsTexts, sectionTexts } from '#source/client/texts/questions-texts';
import { INQUIRIES_FILE, SEARCHES_FILE } from '#source/infrastructure/access-rules';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import {
  ask,
  bodyText,
  openAs,
  openHypothesisReview,
  openQuestion,
  prepare,
  press,
  showToast,
} from '#tests/client/questions/fakes/questions-page';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { answered } from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import { questionFamily, questionHypothesis } from '#tests/support/question-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FUTURE = '2126-01-01T00:00:00Z';
const QUESTION_COUNT = 4;
const { title: CLUE } = questionHypothesis;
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
const guestFamily = { ...questionFamily(), isGuest: true };
const paper = new File(['paper'], 'paper.pdf', { type: 'application/pdf' });
const selectAllChildren = vi.fn<(element: unknown) => void>();

afterEach(() => answered(() => closeWindow(WindowName.QUESTIONS)));

function button(name: RegExp | string): HTMLElement | null {
  return screen.queryByRole('button', { name });
}

function chooseFile(file: File): void {
  fireEvent.change(screen.getByLabelText(questionsTexts.attach), { target: { files: [file] } });
}

function failRequests(): void {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
}

function rowCount(): number {
  return screen.queryAllByRole('listitem').length;
}

async function send(note: string): Promise<void> {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: note } });
  await press(questionsTexts.send);
}

function shownValue(): string | undefined {
  return openWindows().get(WindowName.QUESTIONS);
}

function waitFor(answer: Promise<Response>): void {
  vi.stubGlobal('fetch', () => answer);
}

test('shows the questions to the family without what is private', async () => {
  await openAs(RELATIVE_EMAIL);
  expect(rowCount()).toBe(QUESTION_COUNT);
  expect(screen.getByRole('group', { name: questionsTexts.tabsLabel }).children).toHaveLength(
    questionTabs.length,
  );
  expect(bodyText()).toContain(sectionTexts.parents);
  await openQuestion('grandfather');
  expect(bodyText()).toContain(CLUE);
  expect(bodyText()).toContain(questionsTexts.whereHint);
  expect(bodyText()).not.toContain(questionsTexts.agentTitle);
  expect(button(questionsTexts.found)).toBeNull();
  await press(questionsTexts.title);
  await openQuestion('cousin');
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
    family: guestFamily,
    siteFiles: journalFiles,
  });
  expect(bodyText()).toContain(CLUE);
  expect(bodyText()).not.toContain('Harbour Archive');
  expect(button(CLUE)).toBeNull();
  expect(button(questionsTexts.copy)).toBeNull();
});

test('opens the questions to a guest who asks for the diary', async () => {
  await openAs(ADMINISTRATOR_EMAIL, QuestionTab.JOURNAL, {
    family: guestFamily,
    siteFiles: journalFiles,
  });
  expect(rowCount()).toBe(QUESTION_COUNT);
  expect(screen.queryByRole('group', { name: questionsTexts.tabsLabel })).toBeNull();
  expect(shownValue()).toBe('');
});

test('asks again who the reader is after a failure', async () => {
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather', { beforeStart: failRequests });
  expect(button(questionsTexts.copy)).toBeNull();
  serveWorker(ADMINISTRATOR_EMAIL);
  await ask('grandfather');
  expect(button(questionsTexts.copy)).not.toBeNull();
});

test('keeps the role when an older question about it fails late', async () => {
  const late = Promise.withResolvers<Response>();
  await prepare();
  vi.stubGlobal('fetch', () => late.promise);
  await answered(startQuestions);
  serveWorker(ADMINISTRATOR_EMAIL);
  await ask();
  await answered(() => late.reject(new TypeError('The network is down.')));
  await ask('grandfather');
  expect(button(questionsTexts.copy)).not.toBeNull();
});

test('says when nothing is missing', async () => {
  const family = { ...questionFamily(), hypotheses: [], people: [] };
  await openAs(RELATIVE_EMAIL, '', { family });
  expect(bodyText()).toContain(questionsTexts.emptyQuestions);
});

test.each(['', 'grandfather'])('closes with the button from "%s"', async (value) => {
  await openAs(ADMINISTRATOR_EMAIL, value);
  await press(commonTexts.close);
  expect(openWindows().has(WindowName.QUESTIONS)).toBe(false);
});

test('copies the prompt, or selects it when the browser refuses', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: copyText } });
  vi.stubGlobal('getSelection', () => ({ selectAllChildren }));
  copyText.mockResolvedValueOnce();
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather');
  const prompt = screen.getByTestId('prompt');
  await press(questionsTexts.copy);
  expect(copyText).toHaveBeenCalledWith(prompt.textContent);
  expect(showToast).toHaveBeenLastCalledWith(questionsTexts.copied);
  copyText.mockRejectedValueOnce(new DOMException('refused'));
  await press(questionsTexts.copy);
  expect(selectAllChildren).toHaveBeenCalledWith(prompt);
  expect(showToast).toHaveBeenLastCalledWith(questionsTexts.copyFailed);
});

test('sends what was found and shows it as waiting', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  await press(new RegExp(journalTexts.tabInquiries, 'u'));
  expect(bodyText()).toContain(journalTexts.emptyInquiries);
  await press(new RegExp(questionsTexts.tabOpen, 'u'));
  await openQuestion('grandfather');
  await press(questionsTexts.found);
  await send('');
  expect(bodyText()).toContain(questionsTexts.findMissing);
  chooseFile(new File(['text'], 'notes.txt', { type: 'text/plain' }));
  expect(bodyText()).toContain(wrongFileKindText('notes.txt'));
  chooseFile(paper);
  expect(bodyText()).toContain('paper.pdf');
  await send('book 7');
  expect(showToast).toHaveBeenLastCalledWith(questionsTexts.sent);
  expect(bodyText()).toContain('book 7');
  expect(screen.getByRole('link', { name: /paper\.pdf/u })).toHaveAttribute(
    'data-file',
    'paper.pdf',
  );
  expect(button(questionsTexts.foundMore)).not.toBeNull();
  await press(questionsTexts.title);
  await press(new RegExp(journalTexts.tabInquiries, 'u'));
  expect(rowCount()).toBe(1);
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
  await press(questionsTexts.found);
  await press(questionsTexts.cancel);
  expect(screen.queryByRole('textbox')).toBeNull();
  await press(questionsTexts.found);
  serveWorker(RELATIVE_EMAIL);
  await send('book 7');
  expect(screen.getByTestId('status')).toHaveClass('error');
  expect(screen.getByRole('textbox')).toHaveValue('book 7');
});

test('offers to try again when the finds do not come', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  failRequests();
  await ask('grandfather');
  expect(button(loadingTexts.tryAgain)).not.toBeNull();
  serveWorker(ADMINISTRATOR_EMAIL);
  await press(loadingTexts.tryAgain);
  expect(button(loadingTexts.tryAgain)).toBeNull();
});

test('offers to try again when the diary does not come', async () => {
  await openAs(RELATIVE_EMAIL, QuestionTab.JOURNAL, { beforeStart: failRequests });
  serveWorker(RELATIVE_EMAIL, memoryStore(), journalFiles);
  await press(loadingTexts.tryAgain);
  expect(bodyText()).toContain('Lake parish');
});

test('leaves one kind of question out and writes that into the address', async () => {
  await openAs(RELATIVE_EMAIL);
  await openList(screen.getByRole('combobox', { name: new RegExp(questionsTexts.kindLabel, 'u') }));
  await answered(() => pressOption(new RegExp(sectionTexts.hypotheses, 'u')));
  expect(shownValue()).toBe(
    [QuestionSection.PARENTS, QuestionSection.FACTS, QuestionSection.UNKNOWN].join(','),
  );
});

test('goes back from a question and from another tab to the kind in use', async () => {
  await openAs(RELATIVE_EMAIL, QuestionSection.HYPOTHESES);
  expect(rowCount()).toBeLessThan(QUESTION_COUNT);
  await openQuestion('alone');
  await press(questionsTexts.title);
  expect(shownValue()).toBe(QuestionSection.HYPOTHESES);
  await press(new RegExp(journalTexts.tabJournal, 'u'));
  await press(new RegExp(questionsTexts.tabOpen, 'u'));
  expect(shownValue()).toBe(QuestionSection.HYPOTHESES);
});

test('opens one kind from the address and ignores a kind with nothing in it', async () => {
  await openAs(RELATIVE_EMAIL, QuestionSection.PARENTS);
  expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
  await openAs(RELATIVE_EMAIL, 'nothing');
  expect(rowCount()).toBe(QUESTION_COUNT);
  expect(shownValue()).toBe('');
});

test('shows in a question what was tried and opens the request', async () => {
  await openAs(RELATIVE_EMAIL, 'grandfather', { siteFiles: journalFiles });
  expect(bodyText()).toContain('Lake parish');
  await press(/Harbour Archive/u);
  expect(shownValue()).toBe('harbour');
  expect(bodyText()).toContain('Wait for the clerk');
  expect(bodyText()).not.toContain('desk@example.test');
  await press(questionsTexts.title);
  expect(shownValue()).toBe(QuestionTab.INQUIRIES);
  expect(bodyText()).toContain(statusTexts.waiting);
});

test('goes from a request to its person and back to the requests', async () => {
  await openAs(ADMINISTRATOR_EMAIL, 'harbour', { siteFiles: journalFiles });
  expect(bodyText()).toContain('desk@example.test');
  await press(/Gil/u);
  expect(shownValue()).toBe('grandfather');
  await press(questionsTexts.title);
  expect(shownValue()).toBe(QuestionTab.INQUIRIES);
});

test('opens the diary from the address', async () => {
  await openAs(ADMINISTRATOR_EMAIL, QuestionTab.JOURNAL, { siteFiles: journalFiles });
  expect(bodyText()).toContain('Lake parish');
  expect(shownValue()).toBe(QuestionTab.JOURNAL);
});

test('says that the diary is loading', async () => {
  await openAs(RELATIVE_EMAIL, '', {
    beforeStart: () => waitFor(Promise.withResolvers<Response>().promise),
  });
  await press(new RegExp(journalTexts.tabJournal, 'u'));
  expect(bodyText()).toContain(journalTexts.loading);
  await press(commonTexts.close);
  expect(openWindows().has(WindowName.QUESTIONS)).toBe(false);
});

test('stays closed when the diary comes after the window closes', async () => {
  const late = Promise.withResolvers<Response>();
  await openAs(RELATIVE_EMAIL, 'nothing', { beforeStart: () => waitFor(late.promise) });
  await press(commonTexts.close);
  await answered(() => late.resolve(Response.json({})));
  expect(openWindows().has(WindowName.QUESTIONS)).toBe(false);
});

test('opens the review from the title, but not from a link', async () => {
  const html = '<p class="row-description">Seen in <a href="/list" target="_blank">a list</a></p>';
  const family = {
    ...questionFamily(),
    hypotheses: [{ ...questionHypothesis, bodyHtml: `${html}<script>lost()</script>` }],
  };
  await openAs(RELATIVE_EMAIL, 'grandfather', { family });
  const link = screen.getByRole('link', { name: 'a list' });
  expect(link).toHaveAttribute('href', '/list');
  link.addEventListener('click', (event) => event.preventDefault());
  await answered(() => link.click());
  expect(openHypothesisReview).not.toHaveBeenCalled();
  await press(CLUE);
  expect(openHypothesisReview).toHaveBeenCalledWith('tied', 'grandfather');
});

test('returns to the button of the hypothesis that was reviewed', async () => {
  await openAs(RELATIVE_EMAIL);
  await answered(() => closeWindow(WindowName.QUESTIONS));
  await answered(() => returnToQuestion('grandfather', 'tied'));
  expect(screen.getByRole('button', { name: CLUE })).toHaveFocus();
});
