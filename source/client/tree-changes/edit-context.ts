import type { Hypothesis, Person } from '#source/client/family/family-types';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { family } from '#source/client/family/family-store';
import { toldBirthday } from '#source/client/texts/birthdays-texts';
import {
  noteFromText,
  toldByText,
  treeChangesTexts,
} from '#source/client/texts/tree-changes-texts';
import { toldFactField, toldParent } from '#source/client/tree-changes/told-answer';

const LINE_BREAK_PATTERN = /\s*\n\s*/gu;

export function defaultSource(suggestion: FamilySuggestion | null): string {
  return suggestion == null ? treeChangesTexts.toldByFamily : toldByText(suggestion.authorName);
}

export function suggestedBirthday(suggestion: FamilySuggestion | null): string | null {
  return suggestion == null ? null : toldBirthday(suggestion.message);
}

export function suggestedHypothesis(suggestion: FamilySuggestion | null): Hypothesis | null {
  return family().hypotheses.find(({ id }) => id === suggestion?.hypothesisId) ?? null;
}

export function suggestedNotes(suggestion: FamilySuggestion | null): ReadonlyArray<string> {
  const isPlaced =
    suggestedBirthday(suggestion) != null ||
    toldFactField(suggestion) != null ||
    toldParent(suggestion) != null;
  if (suggestion == null || isPlaced) {
    return [];
  }
  const { authorName, message } = suggestion;
  return [noteFromText(message.replaceAll(LINE_BREAK_PATTERN, ' ').trim(), authorName)];
}

export type EditContext = { person: Person; suggestion: FamilySuggestion | null };
