import '#source/client/styles/journal.css';
import type { Find } from '#source/client/questions/finds-client';
import type { QuestionKinds } from '#source/client/questions/kind-filter';
import type { Question } from '#source/client/questions/questions';
import { loadRole } from '#source/client/access/access-client';
import { canEditPeople } from '#source/client/access/edit-right';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { isGuest } from '#source/client/family/family-store';
import { inquiryHtml } from '#source/client/journal/inquiry-markup';
import {
  forgetJournal,
  inquiryFor,
  loadedJournal,
  loadJournalOnce,
  questionPeople,
  showAttempts,
} from '#source/client/journal/journal-screen';
import { journalTabHtml, pendingCount } from '#source/client/journal/journal-tab';
import { elementOf } from '#source/client/page/dom';
import { copyPrompt } from '#source/client/questions/copy-prompt';
import { chooseFiles, openFindForm, sendFindForm } from '#source/client/questions/find-form';
import { loadFinds } from '#source/client/questions/finds-client';
import { KIND_FILTER_HTML, kindFilter, kindsFrom } from '#source/client/questions/kind-filter';
import {
  questionsAddress,
  QuestionTab,
  questionTabFrom,
} from '#source/client/questions/question-tab';
import { questions, questionFor } from '#source/client/questions/questions';
import {
  backButtonHtml,
  listTitleHtml,
  questionsMessageHtml,
  copyButtonHtml,
  questionActionsHtml,
  questionHtml,
  questionList,
  questionTabsHtml,
  privateHtml,
} from '#source/client/questions/questions-markup';
import { openRequestHtml } from '#source/client/questions/request-markup';
import {
  askAgain,
  canRequest,
  REQUEST_VALUE,
  showRequest,
} from '#source/client/questions/request-screen';
import { isReviewerRole, ReviewRole } from '#source/client/questions/review-role';
import { waitingFinds, waitingQuestions } from '#source/client/questions/waiting-finds';
import { questionsTexts } from '#source/client/texts/questions-texts';
import { requestTexts } from '#source/client/texts/request-texts';
import { GrowingList } from '#source/client/windows/growing-list';
import { isSheetOpen, listenToSheet, showSheet, startSheet } from '#source/client/windows/sheet';

const sheet = { element: 'questions-modal', name: WindowName.QUESTIONS };
const list = new GrowingList(bodyElement);
const screen: QuestionsScreen = {
  failure: null,
  finds: [],
  isFromRequest: false,
  kinds: null,
  openId: '',
  role: ReviewRole.UNKNOWN,
  tab: QuestionTab.OPEN,
};
const kindPanel = kindFilter(
  () => screen.kinds,
  (kinds) => {
    screen.kinds = kinds;
    showSheet(sheet, questionsAddress(screen.tab, kinds));
    kindPanel.sync();
    showListBody();
  },
);

function openQuestions(value = ''): void {
  screen.tab = (isGuest() ? null : questionTabFrom(value)) ?? QuestionTab.OPEN;
  screen.kinds = kindsFrom(value);
  screen.isFromRequest = false;
  showAddressed(value);
  if (!isGuest()) {
    refreshJournal(value).catch(ignoreFailure);
    refreshReview(value).catch(ignoreFailure);
  }
}

export function startQuestions(): void {
  const windowElement = elementOf(sheet.element, HTMLElement);
  Object.assign(screen, { failure: null, finds: [], role: ReviewRole.UNKNOWN });
  forgetJournal();
  registerPageActions({ openQuestions });
  startSheet(sheet, openQuestions);
  listenToSheet(sheet, pressButton, send);
  windowElement.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('a, button, details') == null) {
      target.closest('.hypothesis')?.querySelector<HTMLElement>('.hypothesis-button')?.click();
    }
  });
  windowElement.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLInputElement && target.files != null) {
      chooseFiles([...target.files]);
    }
  });
  if (!isGuest()) {
    loadReviewer().catch(ignoreFailure);
  }
}

function bodyElement(): HTMLElement {
  return elementOf('questions-body', HTMLElement);
}

function footElement(): HTMLElement {
  return elementOf('questions-foot', HTMLElement);
}

function goBack(): void {
  if (screen.isFromRequest) {
    openRequest();
  } else {
    showList();
  }
}

function headElement(): HTMLElement {
  return elementOf('questions-head', HTMLElement);
}

async function loadReviewer(wanted = ''): Promise<void> {
  const { failure, permissions } = await loadRole();
  if (failure != null) {
    return;
  }
  screen.role = permissions.canReview ? ReviewRole.REVIEWER : ReviewRole.READER;
  if (wanted === REQUEST_VALUE && canRequest() && isListShown()) {
    openRequest();
  }
  if (permissions.canReview) {
    await refreshFinds();
  }
}

function openRequest(): void {
  screen.openId = REQUEST_VALUE;
  screen.isFromRequest = false;
  showSheet(sheet, REQUEST_VALUE);
  headElement().innerHTML = backButtonHtml(questionsTexts.title);
  tabsElement().replaceChildren();
  showRequest(isRequestShown).catch(ignoreFailure);
}

function isListShown(): boolean {
  return isSheetOpen(sheet) && screen.openId.length === 0;
}

function isRequestShown(): boolean {
  return isSheetOpen(sheet) && screen.openId === REQUEST_VALUE;
}

function pressButton(button: HTMLButtonElement): void {
  const { back, hypothesisId, inquiryId, questionId, retry, tab } = button.dataset;
  const chosen = questionTabFrom(tab ?? '');
  if (chosen != null) {
    screen.tab = chosen;
    showList();
    tabsElement().querySelector<HTMLElement>(`[data-tab="${chosen}"]`)?.focus();
  } else if (questionId != null) {
    screen.isFromRequest = isRequestShown();
    showQuestion(questionId);
  } else if (inquiryId != null) {
    showInquiry(inquiryId);
  } else if (hypothesisId != null) {
    pageAction('openHypothesisReview')(hypothesisId, screen.openId);
  } else if (back != null) {
    goBack();
  } else if (retry == null || isRequestShown()) {
    pressRequestButton(button);
  } else {
    refreshFinds().catch(ignoreFailure);
    refreshJournal().catch(ignoreFailure);
  }
}

function pressRequestButton(button: HTMLButtonElement): void {
  const { askAgain: askedId, request, retry } = button.dataset;
  if (askedId != null) {
    askAgain(askedId, isRequestShown).catch(ignoreFailure);
  } else if (request == null && retry == null) {
    pressQuestionButton(button);
  } else {
    openRequest();
  }
}

function pressQuestionButton({ dataset }: HTMLButtonElement): void {
  const question = questionFor(screen.openId);
  if (question == null) {
    return;
  }
  if (dataset.copy != null) {
    copyPrompt(question).catch(ignoreFailure);
  } else if (dataset.found != null) {
    openFindForm();
  } else if (dataset.cancel != null) {
    showPrivateParts(question);
  }
}

async function refreshFinds(): Promise<void> {
  const { failure, finds } = await loadFinds();
  Object.assign(screen, { failure, finds: failure == null ? finds : screen.finds });
  const question = questionFor(screen.openId);
  if (!isSheetOpen(sheet) || footElement().querySelector('form') != null) {
    return;
  }
  if (question == null) {
    refreshList();
  } else {
    showPrivateParts(question);
  }
}

async function refreshJournal(value = ''): Promise<void> {
  await loadJournalOnce();
  const question = questionFor(screen.openId);
  if (!isSheetOpen(sheet)) {
    return;
  }
  if (question != null) {
    showAttempts(question);
  } else if (inquiryFor(value) == null || !isListShown()) {
    refreshList();
  } else {
    showInquiry(value);
  }
}

function refreshList(): void {
  if (!isListShown()) {
    return;
  }
  showTabs();
  showListFoot();
  switch (screen.tab) {
    case QuestionTab.INQUIRIES:
    case QuestionTab.JOURNAL:
      showListBody();
      break;
    case QuestionTab.OPEN:
      break;
  }
}

async function refreshReview(value: string): Promise<void> {
  switch (screen.role) {
    case ReviewRole.READER:
      break;
    case ReviewRole.REVIEWER:
      await refreshFinds();
      break;
    case ReviewRole.UNKNOWN:
      await loadReviewer(value);
  }
}

async function send(): Promise<void> {
  const { openId } = screen;
  if (await sendFindForm(openId, () => screen.openId === openId)) {
    await refreshFinds();
  }
}

function showAddressed(value: string): void {
  if (inquiryFor(value) == null) {
    showQuestion(value);
  } else {
    showInquiry(value);
  }
}

function showInquiry(id: string): void {
  const inquiry = inquiryFor(id);
  if (inquiry == null) {
    return;
  }
  screen.openId = id;
  screen.tab = QuestionTab.INQUIRIES;
  showSheet(sheet, id);
  headElement().innerHTML = backButtonHtml(questionsTexts.title);
  tabsElement().replaceChildren();
  bodyElement().innerHTML = inquiryHtml(inquiry, new Date());
  footElement().replaceChildren();
}

function showList(): void {
  const { kinds, tab } = screen;
  screen.openId = '';
  showSheet(sheet, questionsAddress(tab, kinds));
  headElement().innerHTML = listTitleHtml();
  showTabs();
  showListBody();
  showListFoot();
}

function showListFoot(): void {
  footElement().innerHTML = canRequest() ? openRequestHtml() : '';
}

function showListBody(): void {
  const { failure, finds, kinds, tab } = screen;
  switch (tab) {
    case QuestionTab.INQUIRIES:
    case QuestionTab.JOURNAL:
      bodyElement().innerHTML = journalTabHtml({
        failure,
        journal: loadedJournal(),
        questions: waitingQuestions(finds),
        tab,
      });
      break;
    case QuestionTab.OPEN:
      list.draw(questionList(questions(), kinds));
      break;
  }
}

function showQuestion(id: string): void {
  const question = questionFor(id);
  if (question == null && id === REQUEST_VALUE && canRequest()) {
    openRequest();
    return;
  } else if (question == null) {
    showList();
    return;
  }
  screen.openId = question.id;
  showSheet(sheet, question.id);
  headElement().innerHTML = backButtonHtml(
    screen.isFromRequest ? requestTexts.title : questionsTexts.title,
  );
  tabsElement().replaceChildren();
  bodyElement().innerHTML = questionHtml(question);
  footElement().replaceChildren();
  showAttempts(question);
  showPrivateParts(question);
}

function showPrivateParts(question: Question): void {
  const { failure, finds, role } = screen;
  if (!isReviewerRole(role) || !canEditPeople(questionPeople(question))) {
    footElement().replaceChildren();
    return;
  }
  const waiting = waitingFinds(question.id, finds);
  const message = failure == null ? '' : questionsMessageHtml(failure);
  elementOf('question-private', HTMLElement).innerHTML =
    `${message}${privateHtml(question, waiting)}`;
  elementOf('question-copy', HTMLElement).innerHTML = copyButtonHtml();
  footElement().innerHTML = questionActionsHtml(waiting);
}

function showTabs(): void {
  const { finds, tab } = screen;
  const inquiryCount = pendingCount(loadedJournal()) + waitingQuestions(finds).length;
  const tabs = isGuest()
    ? ''
    : questionTabsHtml(tab, {
        [QuestionTab.INQUIRIES]: inquiryCount,
        [QuestionTab.JOURNAL]: 0,
        [QuestionTab.OPEN]: questions().length,
      });
  tabsElement().innerHTML = tabs;
  switch (tab) {
    case QuestionTab.INQUIRIES:
    case QuestionTab.JOURNAL:
      break;
    case QuestionTab.OPEN:
      tabsElement().insertAdjacentHTML('beforeend', KIND_FILTER_HTML);
      kindPanel.draw();
  }
}

function tabsElement(): HTMLElement {
  return elementOf('questions-tabs', HTMLElement);
}

type QuestionsScreen = {
  failure: string | null;
  finds: ReadonlyArray<Find>;
  isFromRequest: boolean;
  kinds: QuestionKinds;
  openId: string;
  role: ReviewRole;
  tab: QuestionTab;
};
