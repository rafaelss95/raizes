import type { Hypothesis } from '#source/client/family/family-types';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { SuggestionStatus } from '#source/infrastructure/wire-format';
import { loadRole } from '#source/client/access/access-client';
import { currentPermissions } from '#source/client/access/access-role';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { ignoreFailure } from '#source/client/controls/elements';
import { family } from '#source/client/family/family-store';
import { SuggestionTab, tabOf } from '#source/client/suggestions/suggestion-tab';
import {
  answerSuggestion,
  loadSuggestions,
  replyToSuggestion,
} from '#source/client/suggestions/suggestions-client';
import { doneText, suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { saveTreeChange } from '#source/client/tree-changes/save-change';
import { SuggestionAction } from '#source/infrastructure/wire-format';

const startState: ReviewState = {
  failure: null,
  isLoading: true,
  isReviewer: false,
  loadedAt: new Date(0),
  suggestions: [],
  tab: SuggestionTab.TO_REVIEW,
};
const work = { isBusy: false, loadNumber: 0 };
export const reviewStore = new Store(startState);

export function answer(
  { id }: FamilySuggestion,
  status: SuggestionStatus,
  message: string,
): Promise<string | null> {
  return change(id, () => answerSuggestion(id, status, message), doneText(status));
}

export function approve(suggestion: FamilySuggestion): void {
  const { documentId, documentPart, hypothesisId, personId } = suggestion;
  const people = findHypothesis(hypothesisId)?.personIds ?? [];
  const [onlyPerson = ''] = people.length === 1 ? people : [];
  closeWindow(WindowName.SUGGESTIONS);
  if (documentPart != null) {
    pageAction('openCorrection')([documentId, documentPart].join(VALUE_SEPARATOR), suggestion);
    return;
  }
  pageAction('openEdit')(personId || onlyPerson, suggestion);
}

export function chooseTab(tab: SuggestionTab): void {
  reviewStore.change({ ...reviewStore.current(), tab });
}

export async function discardHypothesis(
  { hypothesisId, id }: FamilySuggestion,
  message: string,
): Promise<string | null> {
  if (work.isBusy) {
    return null;
  }
  const title = findHypothesis(hypothesisId)?.title ?? '';
  work.isBusy = true;
  const failure = await saveTreeChange(
    { hypothesisId, kind: ChangeKind.HYPOTHESIS, title },
    { note: message, suggestionId: id },
  );
  work.isBusy = false;
  if (failure == null) {
    openSuggestions();
  }
  return failure;
}

export function isDiscard({ action, hypothesisId }: FamilySuggestion): boolean {
  return action === SuggestionAction.DISCARD && findHypothesis(hypothesisId) != null;
}

export function openSuggestions(id = ''): void {
  const isOpen = openWindows().has(WindowName.SUGGESTIONS);
  showWindow(WindowName.SUGGESTIONS, id);
  if (isOpen) {
    startReview();
  }
}

export function reply({ id }: FamilySuggestion, message: string): Promise<string | null> {
  return change(id, () => replyToSuggestion(id, message), suggestionsTexts.replySent);
}

export function showSuggestion(id: string): void {
  showWindow(WindowName.SUGGESTIONS, id);
}

export function startReview(): void {
  work.loadNumber += 1;
  const isReviewer = currentPermissions().canReview || storedText(StorageKey.ADMINISTRATOR) != null;
  reviewStore.change({ ...startState, isReviewer });
  load(work.loadNumber).catch(ignoreFailure);
}

function answeredOf(
  { hasSender, isOwn }: FamilySuggestion,
  answered: FamilySuggestion,
): FamilySuggestion {
  return { ...answered, hasSender, isOwn };
}

async function change(
  id: string,
  send: SuggestionChange,
  sentText: string,
): Promise<string | null> {
  if (work.isBusy) {
    return null;
  }
  work.isBusy = true;
  const { failure, suggestion } = await send();
  work.isBusy = false;
  if (suggestion == null) {
    return failure;
  }
  const state = reviewStore.current();
  reviewStore.change({
    ...state,
    suggestions: state.suggestions.map((other) =>
      other.id === id ? answeredOf(other, suggestion) : other,
    ),
  });
  pageAction('showToast')(sentText);
  if (openedId() === id) {
    showSuggestion('');
  }
  return null;
}

function findHypothesis(id: string): Hypothesis | null {
  return family().hypotheses.find((hypothesis) => hypothesis.id === id) ?? null;
}

async function load(loadNumber: number): Promise<void> {
  const role = await loadRole();
  const isReviewer = role.permissions.canReview;
  const { failure, suggestions } =
    role.failure == null
      ? await loadSuggestions(isReviewer)
      : { failure: role.failure, suggestions: [] };
  const id = openedId();
  if (loadNumber !== work.loadNumber || id == null) {
    return;
  }
  const opened = suggestions.find((suggestion) => suggestion.id === id);
  const tab = opened == null ? reviewStore.current().tab : tabOf(opened);
  reviewStore.change({
    failure,
    isLoading: false,
    isReviewer,
    loadedAt: new Date(),
    suggestions,
    tab,
  });
  if (failure == null && opened == null && id.length > 0) {
    showSuggestion('');
  }
}

function openedId(): string | null {
  return openWindows().get(WindowName.SUGGESTIONS) ?? null;
}

export type ReviewState = {
  failure: string | null;
  isLoading: boolean;
  isReviewer: boolean;
  loadedAt: Date;
  suggestions: ReadonlyArray<FamilySuggestion>;
  tab: SuggestionTab;
};

type SuggestionChange = () => ReturnType<typeof answerSuggestion>;
