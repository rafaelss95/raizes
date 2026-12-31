import type { Find } from '#source/client/questions/finds-client';
import type { QuestionSection } from '#source/client/questions/question-section';
import type { Question } from '#source/client/questions/questions';
import { loadRole } from '#source/client/access/access-client';
import { isOwner } from '#source/client/access/admin-badge';
import { canEditPerson } from '#source/client/access/edit-right';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { enhanceSelect } from '#source/client/controls/select-menu';
import { isSheetOpen, listenToSheet, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { isGuest } from '#source/client/family/family-store';
import { fileRefusal } from '#source/client/forms/attachment-rules';
import { openHypothesisReview } from '#source/client/forms/hypothesis-form';
import { elementOf } from '#source/client/page/dom';
import { agentPrompt } from '#source/client/questions/agent-prompt';
import { loadFinds, sendFind } from '#source/client/questions/finds-client';
import { questions, questionFor } from '#source/client/questions/questions';
import {
  findFormHtml,
  kindSelectHtml,
  listTitleHtml,
  questionsMessageHtml,
  questionActionsHtml,
  questionHtml,
  questionListHtml,
  QuestionTab,
  questionTabsHtml,
  questionTitleHtml,
  privateHtml,
  waitingListHtml,
} from '#source/client/questions/questions-markup';
import { openRequestHtml } from '#source/client/questions/request-markup';
import { askAgain, REQUEST_VALUE, showRequest } from '#source/client/questions/request-screen';
import { waitingFinds, waitingQuestions } from '#source/client/questions/waiting-finds';
import { questionsTexts } from '#source/client/texts/questions-texts';
import { requestTexts } from '#source/client/texts/request-texts';

const sheet = { element: 'questions-modal', name: WindowName.QUESTIONS };
const screen: QuestionsScreen = {
  failure: null,
  files: [],
  finds: [],
  isAdministrator: false,
  isBusy: false,
  isFromRequest: false,
  isRoleKnown: false,
  kind: null,
  openId: '',
  tab: QuestionTab.OPEN,
};

function openQuestions(value = ''): void {
  screen.tab = QuestionTab.OPEN;
  screen.kind = kindFrom(value);
  screen.isFromRequest = false;
  showQuestion(value);
  if (screen.isAdministrator) {
    refreshFinds().catch(ignoreFailure);
  } else if (!screen.isRoleKnown && !isGuest()) {
    loadAdministrator(value).catch(ignoreFailure);
  }
}

export function startQuestions(): void {
  const dialog = elementOf(sheet.element, HTMLElement);
  Object.assign(screen, {
    failure: null,
    files: [],
    finds: [],
    isAdministrator: false,
    isRoleKnown: false,
  });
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

function chooseFiles(files: ReadonlyArray<File>): void {
  const refusals = files.flatMap((file, index) => fileRefusal(file, index) ?? []);
  const [firstRefusal] = refusals;
  screen.files = refusals.length === 0 ? files : [];
  elementOf('find-file-names', HTMLElement).textContent =
    screen.files.length === 0
      ? questionsTexts.attach
      : screen.files.map(({ name }) => name).join(', ');
  showHint(firstRefusal ?? questionsTexts.findHint, refusals.length > 0);
}

async function copyPrompt(question: Question): Promise<void> {
  try {
    await navigator.clipboard.writeText(agentPrompt(question));
    pageAction('showToast')(questionsTexts.copied);
  } catch {
    getSelection()?.selectAllChildren(elementOf('agent-prompt', HTMLElement));
    pageAction('showToast')(questionsTexts.copyFailed);
  }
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
    case QuestionTab.OPEN:
      return kindSelectHtml(questions(), screen.kind);
    case QuestionTab.WAITING:
      return null;
  }
}

function listBodyHtml(): string {
  const { failure, finds, tab } = screen;
  switch (tab) {
    case QuestionTab.OPEN:
      return questionListHtml(questions(), screen.kind);
    case QuestionTab.WAITING:
      return failure == null
        ? waitingListHtml(waitingQuestions(finds))
        : questionsMessageHtml(failure, true);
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
  const { back, hypothesisId, questionId, retry, tab } = button.dataset;
  const chosen = Object.values(QuestionTab).find((each) => each === tab);
  if (chosen != null) {
    screen.tab = chosen;
    showList();
    tabsElement().querySelector<HTMLElement>(`[data-tab="${chosen}"]`)?.focus();
  } else if (questionId != null) {
    screen.isFromRequest = isRequestShown();
    showQuestion(questionId);
  } else if (hypothesisId != null) {
    openHypothesisReview(hypothesisId, screen.openId);
  } else if (back != null) {
    goBack();
  } else if (retry == null || isRequestShown()) {
    pressRequestButton(button);
  } else {
    refreshFinds().catch(ignoreFailure);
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
    screen.files = [];
    footElement().innerHTML = findFormHtml();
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

function refreshList(): void {
  if (isListShown()) {
    showTabs();
    showListFoot();
    refreshWaitingList();
  }
}

function refreshWaitingList(): void {
  switch (screen.tab) {
    case QuestionTab.OPEN:
      break;
    case QuestionTab.WAITING:
      showListBody();
  }
}

async function send(): Promise<void> {
  const { files, isBusy, openId } = screen;
  const message = elementOf('find-note', HTMLTextAreaElement).value.trim();
  if (isBusy) {
    return;
  } else if (files.length === 0 && message.length === 0) {
    showHint(questionsTexts.findMissing, true);
    return;
  }
  screen.isBusy = true;
  showHint(questionsTexts.sending, false);
  const failure = await sendFind(openId, files, message);
  screen.isBusy = false;
  if (failure == null) {
    pageAction('showToast')(questionsTexts.sent);
    if (screen.openId === openId) {
      footElement().replaceChildren();
    }
    await refreshFinds();
  } else if (screen.openId === openId) {
    showHint(failure, true);
  } else {
    pageAction('showToast')(failure);
  }
}

function showHint(text: string, isError: boolean): void {
  const hint = footElement().querySelector('[data-element="find-hint"]');
  if (hint != null) {
    hint.textContent = text;
    hint.classList.toggle('error', isError);
  }
}

function showList(): void {
  screen.openId = '';
  showSheet(sheet, screen.kind ?? '');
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

function canReachQuestion({ hypotheses, personId }: Question): boolean {
  const people =
    personId == null ? hypotheses.flatMap(({ personIds = [] }) => personIds) : [personId];
  return isOwner() || (people.length > 0 && people.every((id) => canEditPerson(id)));
}

function showTabs(): void {
  const { isAdministrator, tab } = screen;
  const tabs = isAdministrator
    ? questionTabsHtml(tab, {
        [QuestionTab.OPEN]: questions().length,
        [QuestionTab.WAITING]: waitingQuestions(screen.finds).length,
      })
    : '';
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
  files: ReadonlyArray<File>;
  finds: ReadonlyArray<Find>;
  isAdministrator: boolean;
  isBusy: boolean;
  isFromRequest: boolean;
  isRoleKnown: boolean;
  kind: QuestionSection | null;
  openId: string;
  tab: QuestionTab;
};
