import type { TypedDate } from '#source/client/birthdays/birth-date';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { RecollectionKind } from '#source/client/recollections/recollection-kind';
import { birthDateProblem, writtenDate } from '#source/client/birthdays/birth-date';
import { textIn } from '#source/client/forms/written-form';
import { AnswerField, fieldName } from '#source/client/recollections/answer-field';
import { AnswerShape, answerShapeOf } from '#source/client/recollections/recollection-kind';
import { birthdayMessageText } from '#source/client/texts/birthdays-texts';
import { parentAnswerText, recollectionTexts } from '#source/client/texts/recollection-texts';

export function readAnswer(form: WrittenForm, kind: RecollectionKind, today: Date): WrittenAnswer {
  switch (answerShapeOf(kind)) {
    case AnswerShape.CITY:
      return writtenAnswer([fieldText(form, AnswerField.TEXT)]);
    case AnswerShape.DAY:
      return birthdayAnswer(form, today);
    case AnswerShape.PARENTS:
      return writtenAnswer(
        [
          { label: recollectionTexts.mother, name: fieldText(form, AnswerField.MOTHER) },
          { label: recollectionTexts.father, name: fieldText(form, AnswerField.FATHER) },
        ].map(({ label, name }) => (name.length === 0 ? '' : parentAnswerText(label, name))),
      );
    case AnswerShape.YEAR:
      return writtenAnswer([fieldText(form, AnswerField.TEXT)]);
  }
}

function birthdayAnswer(form: WrittenForm, today: Date): WrittenAnswer {
  const date: TypedDate = {
    day: fieldText(form, AnswerField.DAY),
    month: fieldText(form, AnswerField.MONTH),
    year: fieldText(form, AnswerField.YEAR),
  };
  const problem = birthDateProblem(date, today);
  return problem == null
    ? writtenAnswer([birthdayMessageText(writtenDate(date), date.year.length > 0)])
    : { answers: [], problem: problem.text };
}

function fieldText(form: WrittenForm, field: AnswerField): string {
  return textIn(form, fieldName(field));
}

function writtenAnswer(texts: ReadonlyArray<string>): WrittenAnswer {
  const answers = texts.filter((text) => text.length > 0);
  return { answers, problem: answers.length === 0 ? recollectionTexts.emptyAnswer : null };
}

type WrittenAnswer = { answers: ReadonlyArray<string>; problem: string | null };
