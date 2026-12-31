import type { Find } from '#source/client/questions/finds-client';
import type { QuestionSection } from '#source/client/questions/question-section';
import type { Question } from '#source/client/questions/questions';
import { loadRole } from '#source/client/access/access-client';
import { isOwner } from '#source/client/access/admin-badge';
import { canEditPerson } from '#source/client/access/edit-right';
import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { enhanceSelect } from '#source/client/controls/select-menu';
import { isSheetOpen, listenToSheet, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { isGuest } from '#source/client/family/family-store';
import { openHypothesisReview } from '#source/client/forms/hypothesis-form';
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
import { questions, questionFor } from '#source/client/questions/questions';
import {
  kindSelectHtml,
  listTitleHtml,
  questionsMessageHtml,
  questionActionsHtml,
  questionsAddress,
  questionTabFrom,
  questionHtml,
  questionListHtml,
  QuestionTab,
  questionTabsHtml,
  questionTitleHtml,
  privateHtml,
} from '#source/client/questions/questions-markup';
import { openRequestHtml } from '#source/client/questions/request-markup';
import { askAgain, REQUEST_VALUE, showRequest } from '#source/client/questions/request-screen';
import { waitingFinds, waitingQuestions } from '#source/client/questions/waiting-finds';
import { questionsTexts } from '#source/client/texts/questions-texts';
import { requestTexts } from '#source/client/texts/request-texts';

const sheet = { element: 'questions-modal', name: WindowName.QUESTIONS };
const screen: QuestionsScreen = {
  failure: null,
  finds: [],
  isAdministrator: false,
  isFromRequest: false,
  isRoleKnown: false,
  kind: null,
  openId: '',
  tab: QuestionTab.OPEN,
};

function openQuestions(value = ''): void {
  screen.tab = (isGuest() ? null : questionTabFrom(value)) ?? QuestionTab.OPEN;
  screen.kind = kindFrom(value);
  screen.isFromRequest = false;
  showAddressed(value);
  if (!isGuest()) {
    refreshJournal(value).catch(ignoreFailure);
  }
  if (screen.isAdministrator) {
    refreshFinds().catch(ignoreFailure);
  } else if (!screen.isRoleKnown && !isGuest()) {
    loadAdministrator(value).catch(ignoreFailure);
  }
}

export function startQuestions(): void {
  const dialog = elementOf(sheet.element, HTMLElement);
  Object.assign(screen, { failure: null, finds: [], isAdministrator: false, isRoleKnown: false });
  forgetJournal();
  registerPageActions({ openQuestions });
  startSheet(sheet, openQuestions);
  listenToSheet(sheet, pressButton, send);
  dialog.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('a, button, details') == null) {
      target.closest('.hypothesis')?.querySelector<HTMLElement>('.hypothesis-button')?.click();
    }
  });
  dialog.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLSelectElement) {
      screen.kind = kindFrom(target.value);
      showSheet(sheet, screen.kind ?? '');
      showListBody();
    } else if (target instanceof HTMLInputElement && target.files != null) {
      chooseFiles([...target.files]);
    }
  });
  if (!isGuest()) {
    loadAdministrator().catch(ignoreFailure);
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

function kindFrom(value: string): QuestionSection | null {
  const listed = questions().map(({ section }) => [section, section] as const);
  return new Map<string, QuestionSection>(listed).get(value) ?? null;
}

function kindsHtml(): string | null {
  switch (screen.tab) {
    case QuestionTab.INQUIRIES:
    case QuestionTab.JOURNAL:
      return null;
    case QuestionTab.OPEN:
      return kindSelectHtml(questions(), screen.kind);
  }
}

function listBodyHtml(): string {
  const { failure, finds, kind, tab } = screen;
  switch (tab) {
    case QuestionTab.INQUIRIES:
    case QuestionTab.JOURNAL:
      return journalTabHtml({
        failure,
        journal: loadedJournal(),
        questions: waitingQuestions(finds),
        tab,
      });
    case QuestionTab.OPEN:
      return questionListHtml(questions(), kind);
  }
}

async function loadAdministrator(wanted = ''): Promise<void> {
  const { failure, isAdministrator } = await loadRole();
  if (failure != null) {
    return;
  }
  Object.assign(screen, { isAdministrator, isRoleKnown: true });
  if (wanted === REQUEST_VALUE && isOwner() && isListShown()) {
    openRequest();
  }
  if (isAdministrator) {
    await refreshFinds();
  }
}

function openRequest(): void {
  screen.openId = REQUEST_VALUE;
  screen.isFromRequest = false;
  showSheet(sheet, REQUEST_VALUE);
  headElement().innerHTML = questionTitleHtml();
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
    openHypothesisReview(hypothesisId, screen.openId);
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
  headElement().innerHTML = questionTitleHtml();
  tabsElement().replaceChildren();
  bodyElement().innerHTML = inquiryHtml(inquiry, new Date());
  footElement().replaceChildren();
}

function showList(): void {
  const { kind, tab } = screen;
  screen.openId = '';
  showSheet(sheet, questionsAddress(tab, kind));
  headElement().innerHTML = listTitleHtml();
  showTabs();
  showListBody();
  showListFoot();
}

function showListFoot(): void {
  footElement().innerHTML = isOwner() ? openRequestHtml() : '';
}

function showListBody(): void {
  bodyElement().innerHTML = listBodyHtml();
}

function showQuestion(id: string): void {
  const question = questionFor(id);
  if (question == null && id === REQUEST_VALUE && isOwner()) {
    openRequest();
    return;
  } else if (question == null) {
    showList();
    return;
  }
  screen.openId = question.id;
  showSheet(sheet, question.id);
  headElement().innerHTML = questionTitleHtml(
    screen.isFromRequest ? requestTexts.title : questionsTexts.title,
  );
  tabsElement().replaceChildren();
  bodyElement().innerHTML = questionHtml(question);
  footElement().replaceChildren();
  showAttempts(question);
  showPrivateParts(question);
}

function showPrivateParts(question: Question): void {
  const { failure, finds, isAdministrator } = screen;
  if (!isAdministrator || !canReachQuestion(question)) {
    footElement().replaceChildren();
    return;
  }
  const waiting = waitingFinds(question.id, finds);
  const message = failure == null ? '' : questionsMessageHtml(failure, true);
  elementOf('question-private', HTMLElement).innerHTML =
    `${message}${privateHtml(question, waiting)}`;
  footElement().innerHTML = questionActionsHtml(waiting);
}

function canReachQuestion(question: Question): boolean {
  const people = questionPeople(question);
  return isOwner() || (people.length > 0 && people.every((id) => canEditPerson(id)));
}

function showTabs(): void {
  const { finds, tab } = screen;
  const inquiryCount = pendingCount(loadedJournal()) + waitingQuestions(finds).length;
  const tabs = isGuest()
    ? ''
    : questionTabsHtml(tab, {
        [QuestionTab.INQUIRIES]: inquiryCount === 0 ? '' : String(inquiryCount),
        [QuestionTab.JOURNAL]: '',
        [QuestionTab.OPEN]: String(questions().length),
      });
  tabsElement().innerHTML = `${tabs}${kindsHtml() ?? ''}`;
  const select = tabsElement().querySelector('select');
  if (select != null) {
    enhanceSelect(select, false);
  }
}

function tabsElement(): HTMLElement {
  return elementOf('questions-tabs', HTMLElement);
}

type QuestionsScreen = {
  failure: string | null;
  finds: ReadonlyArray<Find>;
  isAdministrator: boolean;
  isFromRequest: boolean;
  isRoleKnown: boolean;
  kind: QuestionSection | null;
  openId: string;
  tab: QuestionTab;
};
