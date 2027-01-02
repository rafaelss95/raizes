import type { FilterChoices } from '#source/client/controls/filter-choices';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';

export enum QuestionTab {
  INQUIRIES = 'inquiries',
  JOURNAL = 'journal',
  OPEN = 'open',
}

export const questionTabs = [QuestionTab.OPEN, QuestionTab.INQUIRIES, QuestionTab.JOURNAL] as const;
const tabByName = new Map<string, QuestionTab>(questionTabs.map((tab) => [tab, tab]));

export function questionsAddress(tab: QuestionTab, kinds: FilterChoices): string {
  switch (tab) {
    case QuestionTab.INQUIRIES:
    case QuestionTab.JOURNAL:
      return tab;
    case QuestionTab.OPEN:
      return (kinds ?? []).join(VALUE_SEPARATOR);
  }
}

export function questionTabFrom(value: string): QuestionTab | null {
  return tabByName.get(value) ?? null;
}
