import type { FilterField } from '#source/client/controls/filter-panel';
import type { QuestionSection } from '#source/client/questions/question-section';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { choicesIn } from '#source/client/controls/filter-choices';
import { questionSections } from '#source/client/questions/question-section';
import { questions } from '#source/client/questions/questions';
import { questionsTexts, sectionTexts } from '#source/client/texts/questions-texts';

export function kindFields(
  kinds: QuestionKinds,
  change: (kinds: QuestionKinds) => void,
): ReadonlyArray<FilterField> {
  return [
    {
      choose: (choices): void =>
        change(choices == null ? null : choicesIn(choices, listedSections())),
      chosen: () => kinds,
      hasSearch: false,
      label: questionsTexts.kindLabel,
      name: 'question-kind',
      options: listedSections().map((section) => ({
        count: questions().filter((question) => question.section === section).length,
        text: sectionTexts[section],
        value: section,
      })),
    },
  ];
}

export function kindsFrom(value: string): QuestionKinds {
  return choicesIn(value.split(VALUE_SEPARATOR), listedSections());
}

function listedSections(): ReadonlyArray<QuestionSection> {
  const listed = new Set(questions().map(({ section }) => section));
  return questionSections.filter((section) => listed.has(section));
}

export type QuestionKinds = ReadonlyArray<QuestionSection> | null;
