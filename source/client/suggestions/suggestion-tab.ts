import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { SuggestionStatus } from '#source/infrastructure/wire-format';

export enum SuggestionTab {
  RESOLVED = 'resolved',
  TO_REVIEW = 'to-review',
  WAITING = 'waiting',
}

const tabByStatus = {
  [SuggestionStatus.ADDED]: SuggestionTab.RESOLVED,
  [SuggestionStatus.APPROVED]: SuggestionTab.RESOLVED,
  [SuggestionStatus.PENDING]: SuggestionTab.TO_REVIEW,
  [SuggestionStatus.REFUSED]: SuggestionTab.RESOLVED,
  [SuggestionStatus.REVIEWED]: SuggestionTab.RESOLVED,
  [SuggestionStatus.WAITING]: SuggestionTab.WAITING,
} satisfies Record<SuggestionStatus, SuggestionTab>;
export const suggestionTabs = [
  SuggestionTab.TO_REVIEW,
  SuggestionTab.WAITING,
  SuggestionTab.RESOLVED,
];

export function tabOf({ status }: FamilySuggestion): SuggestionTab {
  return tabByStatus[status];
}
