import type { QuestionSection } from '#source/client/questions/question-section';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { choicesIn } from '#source/client/controls/filter-choices';
import { FilterPanel } from '#source/client/controls/filter-panel';
import { questionSections } from '#source/client/questions/question-section';
import { questions } from '#source/client/questions/questions';
import { questionsTexts, sectionTexts } from '#source/client/texts/questions-texts';

export const KIND_FILTER_HTML = '<div class="filter-panel" data-element="question-kinds"></div>';

export function kindFilter(
  current: () => QuestionKinds,
  change: (kinds: QuestionKinds) => void,
): FilterPanel {
  return new FilterPanel('question-kinds', () => [
    {
      choose: (choices): void => {
        change(choices == null ? null : choicesIn(choices, listedSections()));
      },
      chosen: current,
      hasSearch: false,
      label: questionsTexts.kindLabel,
      name: 'question-kind',
      options: listedSections().map((section) => ({
        count: questions().filter((question) => question.section === section).length,
        text: sectionTexts[section],
        value: section,
      })),
    },
  ]);
}

export function kindsFrom(value: string): QuestionKinds {
  return choicesIn(value.split(VALUE_SEPARATOR), listedSections());
}

function listedSections(): ReadonlyArray<QuestionSection> {
  const listed = new Set(questions().map(({ section }) => section));
  return questionSections.filter((section) => listed.has(section));
}

export type QuestionKinds = ReadonlyArray<QuestionSection> | null;
