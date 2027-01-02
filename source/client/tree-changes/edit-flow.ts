import type { Hypothesis } from '#source/client/family/family-types';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { TreeChange } from '#source/client/tree-changes/change-types';
import { openedWindow, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { findPerson } from '#source/client/family/family-store';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { sendTreeChange } from '#source/client/tree-changes/changes-client';
import { showSavedEntries } from '#source/client/tree-changes/changes-store';
import { EditTab } from '#source/client/tree-changes/edit-tab';
import { forgetSentChange, saveTreeChange } from '#source/client/tree-changes/save-change';
import { toldParent } from '#source/client/tree-changes/told-answer';
import { SuggestionKind } from '#source/infrastructure/wire-format';

const usualOpening: Opening = { suggestion: null, tab: EditTab.DATA };
export const editStore = new Store<EditState>({ ...usualOpening, openNumber: 0, startId: '' });
const waiting: WaitingOpening = { opening: null };

export function beginEdit(personId: string): string {
  const opening = waiting.opening ?? usualOpening;
  waiting.opening = null;
  forgetSentChange();
  const startId = findPerson(personId) == null ? '' : personId;
  editStore.change({ ...opening, openNumber: editStore.current().openNumber + 1, startId });
  return startId;
}

export function chooseEditTab(tab: EditTab): void {
  editStore.change({ ...editStore.current(), tab });
}

export function choosePerson(personId: string): void {
  openedWindow(WindowName.EDIT, personId);
}

export function openEdit(personId: string, suggestion: FamilySuggestion | null = null): void {
  const isRelative = suggestion?.kind === SuggestionKind.GENERAL || toldParent(suggestion) != null;
  openAt(personId, { suggestion, tab: isRelative ? EditTab.RELATIVE : EditTab.DATA });
}

export function openRelative(personId: string): void {
  openAt(personId, { suggestion: null, tab: EditTab.RELATIVE });
}

export async function saveEdit(change: TreeChange, saved: SavedEdit): Promise<string | null> {
  const { closedHypothesis, note, suggestionId } = saved;
  const failure = await saveTreeChange(change, { note, suggestionId });
  if (failure == null && closedHypothesis != null) {
    await closeHypothesis(closedHypothesis);
  }
  return failure;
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

function openAt(personId: string, opening: Opening): void {
  waiting.opening = opening;
  showWindow(WindowName.EDIT, personId);
}

type EditState = Opening & OpeningStart;

type Opening = { suggestion: FamilySuggestion | null; tab: EditTab };

type OpeningStart = { openNumber: number; startId: string };

type SavedEdit = { closedHypothesis: Hypothesis | null; note: string; suggestionId: string };

type WaitingOpening = { opening: Opening | null };
