import type { TypedDate } from '#source/client/birthdays/birth-date';
import type { RecollectionKind } from '#source/client/recollections/recollection-kind';
import { birthDateProblem, writtenDate } from '#source/client/birthdays/birth-date';
import { elementOf } from '#source/client/page/dom';
import { AnswerShape, answerShapeOf } from '#source/client/recollections/recollection-kind';
import { AnswerField } from '#source/client/recollections/recollection-markup';
import { birthdayMessageText } from '#source/client/texts/birthdays-texts';
import { parentAnswerText, recollectionTexts } from '#source/client/texts/recollection-texts';

export function readAnswer(kind: RecollectionKind, today: Date): WrittenAnswer {
  switch (answerShapeOf(kind)) {
    case AnswerShape.CITY:
      return writtenAnswer([fieldText(AnswerField.TEXT)]);
    case AnswerShape.DAY:
      return birthdayAnswer(today);
    case AnswerShape.PARENTS:
      return writtenAnswer(
        [
          { label: recollectionTexts.mother, name: fieldText(AnswerField.MOTHER) },
          { label: recollectionTexts.father, name: fieldText(AnswerField.FATHER) },
        ].map(({ label, name }) => (name.length === 0 ? '' : parentAnswerText(label, name))),
      );
    case AnswerShape.YEAR:
      return writtenAnswer([fieldText(AnswerField.TEXT)]);
  }
}

function birthdayAnswer(today: Date): WrittenAnswer {
  const date: TypedDate = {
    day: fieldText(AnswerField.DAY),
    month: fieldText(AnswerField.MONTH),
    year: fieldText(AnswerField.YEAR),
  };
  const problem = birthDateProblem(date, today);
  return problem == null
    ? writtenAnswer([birthdayMessageText(writtenDate(date), date.year.length > 0)])
    : { answers: [], problem: problem.text };
}

function fieldText(field: AnswerField): string {
  return elementOf(`recollection-${field}`, HTMLInputElement).value.trim();
}

function writtenAnswer(texts: ReadonlyArray<string>): WrittenAnswer {
  const answers = texts.filter((text) => text.length > 0);
  return { answers, problem: answers.length === 0 ? recollectionTexts.emptyAnswer : null };
}

type WrittenAnswer = { answers: ReadonlyArray<string>; problem: string | null };
