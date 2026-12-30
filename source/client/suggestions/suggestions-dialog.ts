import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { NoteForm } from '#source/client/suggestions/suggestions-markup';
import { loadRole } from '#source/client/access/access-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import {
  closeSheet,
  isSheetOpen,
  listenToSheet,
  showSheet,
  startSheet,
} from '#source/client/dialogs/sheet';
import { elementOf } from '#source/client/page/dom';
import {
  answerSuggestion,
  loadSuggestions,
  replyToSuggestion,
} from '#source/client/suggestions/suggestions-client';
import {
  backTitleHtml,
  detailHtml,
  listHtml,
  loadingHtml,
  noteFormHtml,
  retryHtml,
  reviewActionsHtml,
  SuggestionTab,
  tabOf,
  tabsHtml,
  titleHtml,
} from '#source/client/suggestions/suggestions-markup';
import { doneText, suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { SuggestionStatus, suggestionStatusOrNull } from '#source/infrastructure/wire-format';

const sheet = { element: 'suggestions-modal', name: WindowName.SUGGESTIONS };
const suggestionTabs = new Map<string, SuggestionTab>(
  Object.values(SuggestionTab).map((tab) => [tab, tab]),
);
const noteForms = new Map<SuggestionStatus, NoteForm>([
  [
    SuggestionStatus.APPROVED,
    {
      button: suggestionsTexts.confirmApproval,
      canCancel: true,
      example: suggestionsTexts.approveExample,
      hint: suggestionsTexts.approveHint,
      isDanger: false,
      label: suggestionsTexts.approveNote,
    },
  ],
  [
    SuggestionStatus.REFUSED,
    {
      button: suggestionsTexts.confirmRefusal,
      canCancel: true,
      example: suggestionsTexts.refuseExample,
      hint: suggestionsTexts.refuseHint,
      isDanger: true,
      label: suggestionsTexts.refuseNote,
    },
  ],
  [
    SuggestionStatus.WAITING,
    {
      button: suggestionsTexts.confirmQuestion,
      canCancel: true,
      example: suggestionsTexts.askExample,
      hint: suggestionsTexts.askHint,
      isDanger: false,
      label: suggestionsTexts.askNote,
    },
  ],
]);
const screen: SuggestionsScreen = {
  answer: null,
  isBusy: false,
  isReviewer: false,
  loadNumber: 0,
  openId: '',
  suggestions: [],
  tab: SuggestionTab.TO_REVIEW,
};

function openSuggestions(id = ''): void {
  screen.answer = null;
  screen.openId = id;
  screen.tab = SuggestionTab.TO_REVIEW;
  screen.loadNumber += 1;
  showSheet(sheet, id);
  writeHead();
  tabsElement().replaceChildren();
  bodyElement().innerHTML = loadingHtml();
  footElement().replaceChildren();
  load(screen.loadNumber).catch(ignoreFailure);
}

export function showReviewer(isReviewer: boolean): void {
  screen.isReviewer = isReviewer;
  elementOf('suggestions-item-text', HTMLElement).textContent = isReviewer
    ? suggestionsTexts.received
    : suggestionsTexts.sent;
}

export function startSuggestions(): void {
  registerPageActions({ openSuggestions });
  startSheet(sheet, openSuggestions);
  listenToSheet(sheet, pressButton, send);
}

function bodyElement(): HTMLElement {
  return elementOf('suggestions-body', HTMLElement);
}

function chooseAnswer(status: SuggestionStatus): void {
  const form = noteForms.get(status);
  if (form == null) {
    change(() => answerSuggestion(screen.openId, status, ''), doneText(status)).catch(
      ignoreFailure,
    );
    return;
  }
  screen.answer = status;
  footElement().innerHTML = noteFormHtml(form);
  noteElement().focus({ preventScroll: true });
}

async function change(action: SuggestionChange, sentText: string): Promise<void> {
  if (screen.isBusy) {
    return;
  }
  screen.isBusy = true;
  const { openId } = screen;
  const { failure, suggestion } = await action();
  screen.isBusy = false;
  if (suggestion == null) {
    if (screen.openId === openId) {
      showFailure(failure ?? '');
    } else {
      pageAction('showToast')(failure ?? '');
    }
    return;
  }
  screen.suggestions = screen.suggestions.map((other) =>
    other.id === suggestion.id
      ? { ...suggestion, hasSender: other.hasSender, isOwn: other.isOwn }
      : other,
  );
  pageAction('showToast')(sentText);
  if (isSheetOpen(sheet) && [openId, ''].includes(screen.openId)) {
    screen.answer = null;
    showList();
  }
}

function footElement(): HTMLElement {
  return elementOf('suggestions-foot', HTMLElement);
}

async function load(loadNumber: number): Promise<void> {
  const role = await loadRole();
  const isReviewer = role.isAdministrator;
  const { failure, suggestions } =
    role.failure == null
      ? await loadSuggestions(isReviewer)
      : { failure: role.failure, suggestions: [] };
  if (loadNumber !== screen.loadNumber || !isSheetOpen(sheet)) {
    return;
  }
  Object.assign(screen, { isReviewer, suggestions });
  if (failure != null) {
    bodyElement().innerHTML = retryHtml(failure);
    return;
  }
  const opened = openedSuggestion();
  if (opened == null) {
    showList();
  } else {
    screen.tab = tabOf(opened);
    showDetail(opened);
  }
}

function isWaiting(status: SuggestionStatus | null): boolean {
  return status === SuggestionStatus.WAITING;
}

function noteElement(): HTMLTextAreaElement {
  return elementOf('suggestion-note', HTMLTextAreaElement);
}

function noteHintElement(): HTMLElement {
  return elementOf('suggestion-note-hint', HTMLElement);
}

function openedSuggestion(): FamilySuggestion | null {
  return screen.suggestions.find(({ id }) => id === screen.openId) ?? null;
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const status = suggestionStatusOrNull(dataset.statusAction ?? '');
  const tab = suggestionTabs.get(dataset.tab ?? '');
  const { openPerson, suggestion } = dataset;
  if (status != null) {
    chooseAnswer(status);
  } else if (tab != null) {
    screen.tab = tab;
    showList();
    tabsElement().querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus();
  } else if (suggestion != null) {
    showSuggestion(suggestion);
  } else if (openPerson != null) {
    closeSheet(sheet);
    pageAction('openPerson')(openPerson);
  } else if (dataset.back == null) {
    pressOpenedButton(dataset);
  } else {
    showList();
  }
}

function pressOpenedButton(dataset: DOMStringMap): void {
  if (dataset.cancel != null) {
    showSuggestion(screen.openId);
  } else if (dataset.retry != null) {
    openSuggestions(screen.openId);
  } else if (dataset.reply != null) {
    showReplyForm(true);
  } else if (dataset.suggest != null) {
    closeSheet(sheet);
    pageAction('openSuggestion')(null);
  }
}

async function send(): Promise<void> {
  const note = noteElement().value.trim();
  const { answer, openId } = screen;
  if (note.length === 0 && (answer == null || isWaiting(answer))) {
    showFailure(suggestionsTexts.textMissing);
    noteElement().focus({ preventScroll: true });
    return;
  }
  noteHintElement().textContent = suggestionsTexts.saving;
  await (answer == null
    ? change(() => replyToSuggestion(openId, note), suggestionsTexts.replySent)
    : change(() => answerSuggestion(openId, answer, note), doneText(answer)));
}

function showDetail(suggestion: FamilySuggestion): void {
  const { isReviewer } = screen;
  writeHead();
  tabsElement().replaceChildren();
  bodyElement().innerHTML = detailHtml(suggestion, isReviewer);
  if (isReviewer) {
    footElement().innerHTML = reviewActionsHtml(suggestion);
  } else if (isWaiting(suggestion.status)) {
    showReplyForm(false);
  } else {
    footElement().replaceChildren();
  }
}

function showFailure(failure: string): void {
  const hint = footElement().querySelector('[data-element="suggestion-note-hint"]');
  if (hint == null) {
    pageAction('showToast')(failure);
  } else {
    hint.textContent = failure;
    hint.classList.add('error');
  }
}

function showList(): void {
  const { isReviewer, suggestions, tab } = screen;
  screen.openId = '';
  showSheet(sheet);
  writeHead();
  const shown = isReviewer
    ? suggestions.filter((suggestion) => tabOf(suggestion) === tab)
    : suggestions;
  tabsElement().innerHTML = isReviewer ? tabsHtml(suggestions, tab) : '';
  bodyElement().innerHTML = listHtml(shown, isReviewer ? tab : null, new Date());
  footElement().replaceChildren();
}

function showReplyForm(canCancel: boolean): void {
  footElement().innerHTML = noteFormHtml({
    button: suggestionsTexts.reply,
    canCancel,
    example: suggestionsTexts.replyExample,
    hint: '',
    isDanger: false,
    label: suggestionsTexts.replyNote,
  });
  if (canCancel) {
    noteElement().focus({ preventScroll: true });
  }
}

function showSuggestion(id: string): void {
  screen.answer = null;
  screen.openId = id;
  const suggestion = openedSuggestion();
  if (suggestion == null) {
    showList();
    return;
  }
  showSheet(sheet, id);
  showDetail(suggestion);
}

function tabsElement(): HTMLElement {
  return elementOf('suggestions-tabs', HTMLElement);
}

function writeHead(): void {
  const { isReviewer, openId } = screen;
  elementOf('suggestions-head', HTMLElement).innerHTML =
    openId.length === 0 ? titleHtml(isReviewer) : backTitleHtml();
}

type SuggestionChange = () => ReturnType<typeof answerSuggestion>;

type SuggestionsScreen = {
  answer: SuggestionStatus | null;
  isBusy: boolean;
  isReviewer: boolean;
  loadNumber: number;
  openId: string;
  suggestions: ReadonlyArray<FamilySuggestion>;
  tab: SuggestionTab;
};
