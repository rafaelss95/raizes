import type { Hypothesis } from '#source/client/family/family-types';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { TreeChange } from '#source/client/tree-changes/change-types';
import { registerWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { closeSelects, enhanceSelect } from '#source/client/controls/select-menu';
import { family, findPerson } from '#source/client/family/family-store';
import { isMarkedIn, writtenForm } from '#source/client/forms/written-form';
import { elementOf } from '#source/client/page/dom';
import { answerSuggestion } from '#source/client/suggestions/suggestions-client';
import { retryHtml } from '#source/client/suggestions/suggestions-markup';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { doneText } from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { changeTitle } from '#source/client/texts/tree-news-texts';
import { changeStatus } from '#source/client/tree-changes/change-status';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { subjectOf } from '#source/client/tree-changes/changed-family';
import { loadTreeHistory, sendTreeChange } from '#source/client/tree-changes/changes-client';
import { showSavedEntries } from '#source/client/tree-changes/changes-store';
import { PARENTAGE_FIELD, showDoubtFields } from '#source/client/tree-changes/doubt-fields';
import { suggestedHypothesis } from '#source/client/tree-changes/edit-context';
import {
  chooserHtml,
  editFootHtml,
  editFormHtml,
  editTabsHtml,
  editTitleHtml,
} from '#source/client/tree-changes/edit-markup';
import { EditTab, editTabs } from '#source/client/tree-changes/edit-tab';
import { drawForEditor } from '#source/client/tree-changes/editor-window';
import {
  isGodparentField,
  showGodparentFields,
} from '#source/client/tree-changes/godparent-fields';
import { historyHtml } from '#source/client/tree-changes/history-list';
import { personFormHtml, readPersonForm } from '#source/client/tree-changes/person-form';
import {
  readRelativeForm,
  relativeFormHtml,
  showRelationFields,
} from '#source/client/tree-changes/relative-form';
import { toldParent } from '#source/client/tree-changes/told-answer';
import { confirmDiscard, rememberFormValues } from '#source/client/windows/discard-confirmation';
import { waitingHtml } from '#source/client/windows/loading';
import { closeSheet, isSheetOpen, listenToSheet, showSheet } from '#source/client/windows/sheet';
import { startDismissal } from '#source/client/windows/window-dismissal';
import { SuggestionKind, SuggestionStatus } from '#source/infrastructure/wire-format';

const FORM = 'edit';
const readers = {
  [EditTab.DATA]: readPersonForm,
  [EditTab.HISTORY]: null,
  [EditTab.RELATIVE]: readRelativeForm,
} satisfies Record<EditTab, unknown>;
const sheet = { element: 'edit-modal', name: WindowName.EDIT };
const screen: EditScreen = {
  isBusy: false,
  openNumber: 0,
  personId: '',
  sent: { id: '', text: '' },
  suggestion: null,
  tab: EditTab.DATA,
};

function openEdit(personId: string, suggestion: FamilySuggestion | null = null): void {
  const isRelative = suggestion?.kind === SuggestionKind.GENERAL || toldParent(suggestion) != null;
  openAt(isRelative ? EditTab.RELATIVE : EditTab.DATA, personId, suggestion);
}

function openAt(tab: EditTab, personId: string, suggestion: FamilySuggestion | null = null): void {
  const isKnown = findPerson(personId) != null;
  Object.assign(screen, {
    openNumber: screen.openNumber + 1,
    personId: isKnown ? personId : '',
    sent: { id: '', text: '' },
    suggestion,
    tab,
  });
  showSheet(sheet, screen.personId);
  if (suggestion == null) {
    headElement().innerHTML = editTitleHtml(null, null);
    tabsElement().replaceChildren();
    bodyElement().innerHTML = waitingHtml(loadingTexts.edit);
    footElement().replaceChildren();
    drawForEditor(sheet, screen, draw).catch(ignoreFailure);
  } else {
    draw();
  }
}

export async function saveTreeChange(
  change: TreeChange,
  { note, suggestionId }: SavedNote,
): Promise<string | null> {
  const text = JSON.stringify(change);
  if (screen.sent.text !== text) {
    screen.sent = { id: crypto.randomUUID(), text };
  }
  const { id } = screen.sent;
  const { active, failure } = await sendTreeChange({ change, id, message: note, suggestionId });
  if (active == null) {
    return failure;
  }
  screen.sent = { id: '', text: '' };
  showSavedEntries(active);
  const personId = subjectOf(change);
  const title = changeTitle(change, findPerson(personId)?.name ?? '');
  pageAction('showNotice')(title, () => {
    changeStatus(id, true).catch(ignoreFailure);
  });
  return null;
}

export function startEdit(): void {
  registerPageActions({ openEdit, openRelative: (personId) => openAt(EditTab.RELATIVE, personId) });
  registerWindow(sheet.name, { close: closeWithQuestion, open: openEdit });
  startDismissal(elementOf(sheet.element, HTMLElement), closeWithQuestion);
  listenToSheet(sheet, pressButton, send);
  elementOf(sheet.element, HTMLElement).addEventListener('change', ({ target }) => {
    if (!(target instanceof HTMLSelectElement)) {
      return;
    }
    if (target.dataset.element === 'edit-relation') {
      showRelationFields();
      showDoubtFields();
    } else if (isGodparentField(target.dataset.element ?? '')) {
      showGodparentFields();
    } else if (target.dataset.element === PARENTAGE_FIELD) {
      showDoubtFields();
    } else if (target.dataset.element === 'edit-person' && target.value.length > 0) {
      screen.personId = target.value;
      showSheet(sheet, screen.personId);
      draw();
    }
  });
}

async function approveOnly({ id }: FamilySuggestion): Promise<void> {
  if (screen.isBusy) {
    return;
  }
  screen.isBusy = true;
  showStatus(treeChangesTexts.saving, false);
  const { failure } = await answerSuggestion(id, SuggestionStatus.APPROVED, message());
  screen.isBusy = false;
  if (failure == null) {
    pageAction('showToast')(doneText(SuggestionStatus.APPROVED));
    closeSheet(sheet);
    pageAction('openSuggestions')();
  } else {
    showStatus(failure, true);
  }
}

function bodyElement(): HTMLElement {
  return elementOf('edit-body', HTMLElement);
}

function close(): void {
  closeSelects();
  closeSheet(sheet);
}

async function closeHypothesis({ id, title }: Hypothesis): Promise<void> {
  const { active } = await sendTreeChange({
    change: { hypothesisId: id, kind: ChangeKind.HYPOTHESIS, title },
    id: crypto.randomUUID(),
    message: '',
    suggestionId: '',
  });
  if (active == null) {
    pageAction('showToast')(treeChangesTexts.hypothesisFailure);
  } else {
    showSavedEntries(active);
  }
}

function closeWithQuestion(): void {
  if (isSheetOpen(sheet)) {
    leave(close);
  }
}

function draw(): void {
  const { personId, suggestion, tab } = screen;
  const person = findPerson(personId);
  closeSelects();
  headElement().innerHTML = editTitleHtml(person?.name ?? null, suggestion);
  bodyElement().scrollTo(0, 0);
  if (person == null) {
    tabsElement().replaceChildren();
    bodyElement().innerHTML = chooserHtml(suggestion);
    footElement().innerHTML = editFootHtml(suggestion, false);
    enhanceSelects();
    return;
  }
  tabsElement().innerHTML = editTabsHtml(tab);
  switch (tab) {
    case EditTab.DATA:
      drawForm(personFormHtml({ person, suggestion }));
      showGodparentFields();
      break;
    case EditTab.HISTORY:
      bodyElement().innerHTML = waitingHtml(loadingTexts.edit);
      footElement().replaceChildren();
      loadHistory(screen.openNumber).catch(ignoreFailure);
      break;
    case EditTab.RELATIVE:
      drawForm(relativeFormHtml({ person, suggestion }));
      showRelationFields();
      showDoubtFields();
      break;
  }
}

function drawForm(fields: string): void {
  const { suggestion } = screen;
  bodyElement().innerHTML = editFormHtml(suggestion, fields);
  footElement().innerHTML = editFootHtml(suggestion, true);
  enhanceSelects();
  showDoubtFields();
  rememberFormValues(FORM);
}

function enhanceSelects(): void {
  for (const select of bodyElement().querySelectorAll('select')) {
    const { element = '' } = select.dataset;
    enhanceSelect(select, element === 'edit-person' || isGodparentField(element));
  }
}

function footElement(): HTMLElement {
  return elementOf('edit-foot', HTMLElement);
}

function headElement(): HTMLElement {
  return elementOf('edit-head', HTMLElement);
}

function isCurrent(openNumber: number, tab: EditTab): boolean {
  return openNumber === screen.openNumber && screen.tab === tab && isSheetOpen(sheet);
}

function leave(onLeave: () => void): void {
  const hasForm = bodyElement().querySelector('form') != null;
  if (!hasForm || !confirmDiscard(FORM, onLeave)) {
    onLeave();
  }
}

async function loadHistory(openNumber: number): Promise<void> {
  const { entries, failure } = await loadTreeHistory();
  if (isCurrent(openNumber, EditTab.HISTORY)) {
    bodyElement().innerHTML =
      entries == null ? retryHtml(failure) : historyHtml(entries, screen.personId);
  }
}

function message(): string {
  const field = bodyElement().querySelector<HTMLTextAreaElement>('[data-element="edit-message"]');
  return field?.value.trim() ?? '';
}

function openTab(tab: EditTab): void {
  if (tab === screen.tab) {
    return;
  }
  leave(() => {
    screen.tab = tab;
    draw();
    tabsElement().querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus();
  });
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { change, isUndone, openPerson, retry } = dataset;
  const { suggestion } = screen;
  const tab = editTabs.find((other) => other === dataset.tab);
  if (tab != null) {
    openTab(tab);
  } else if (change != null) {
    pressHistory(change, isUndone === 'true').catch(ignoreFailure);
  } else if (openPerson != null) {
    closeSheet(sheet);
    pageAction('openPerson')(openPerson);
  } else if (retry != null) {
    openEdit(screen.personId, suggestion);
  } else if (suggestion != null && dataset.approveOnly != null) {
    approveOnly(suggestion).catch(ignoreFailure);
  } else if (suggestion != null && dataset.back != null) {
    leave(() => {
      close();
      pageAction('openSuggestions')(suggestion.id);
    });
  }
}

async function pressHistory(id: string, isUndone: boolean): Promise<void> {
  const { openNumber } = screen;
  const entries = await changeStatus(id, isUndone);
  if (entries == null || !isCurrent(openNumber, EditTab.HISTORY)) {
    return;
  }
  if (family().people.some((person) => person.id === screen.personId)) {
    bodyElement().innerHTML = historyHtml(entries, screen.personId);
  } else {
    closeSheet(sheet);
  }
}

async function save(change: TreeChange): Promise<void> {
  const { personId, suggestion } = screen;
  const hypothesis = suggestedHypothesis(suggestion);
  const isClosing = hypothesis != null && isMarkedIn(writtenForm(bodyElement()), 'edit-hypothesis');
  showStatus(treeChangesTexts.saving, false);
  const saved = { note: message(), suggestionId: suggestion?.id ?? '' };
  const failure = await saveTreeChange(change, saved);
  if (failure != null) {
    showStatus(failure, true);
    return;
  }
  if (isClosing) {
    await closeHypothesis(hypothesis);
  }
  close();
  pageAction('openPerson')(subjectOf(change) ?? personId);
}

async function send(): Promise<void> {
  const { personId, suggestion, tab } = screen;
  const person = findPerson(personId);
  const read = readers[tab];
  if (screen.isBusy || person == null || read == null) {
    return;
  }
  const { change, field, problem } = read(
    writtenForm(bodyElement()),
    { person, suggestion },
    new Date(),
  );
  if (change == null) {
    showStatus(problem, true);
    showProblemField(field);
    return;
  }
  screen.isBusy = true;
  await save(change);
  screen.isBusy = false;
}

function showProblemField(name: string | null): void {
  if (name == null) {
    return;
  }
  const field = elementOf(name, HTMLInputElement);
  field.closest('details')?.setAttribute('open', '');
  field.focus();
}

function showStatus(text: string, isError: boolean): void {
  const status = elementOf('edit-status', HTMLElement);
  status.textContent = text;
  status.classList.toggle('error', isError);
}

function tabsElement(): HTMLElement {
  return elementOf('edit-tabs', HTMLElement);
}

type EditScreen = {
  isBusy: boolean;
  openNumber: number;
  personId: string;
  sent: SentText;
  suggestion: FamilySuggestion | null;
  tab: EditTab;
};

type SavedNote = { note: string; suggestionId: string };

type SentText = { id: string; text: string };
