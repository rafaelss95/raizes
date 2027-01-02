import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { TypedDate } from '#source/client/birthdays/birth-date';
import type { ToldDate } from '#source/client/birthdays/told-dates';
import { writtenDate } from '#source/client/birthdays/birth-date';
import { personOf } from '#source/client/family/family-store';
import { postSuggestion } from '#source/client/forms/submission';
import { birthdayMessageText } from '#source/client/texts/birthdays-texts';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

export async function sentDate(
  id: string,
  author: string,
  date: TypedDate,
): Promise<SuggestionAnswer> {
  const message = birthdayMessageText(writtenDate(date), date.year.length > 0);
  const response = await postSuggestion({
    [wireFields.author]: author,
    [wireFields.kind]: SuggestionKind.PERSON,
    [wireFields.message]: message,
    [wireFields.personId]: id,
    [wireFields.personName]: personOf(id).name,
  });
  return answerFrom(await response.text());
}

export function toldDateFrom({ day, month, year }: TypedDate): ToldDate {
  return {
    day: numberFrom(day),
    month: numberFrom(month),
    year: year.length === 0 ? null : numberFrom(year),
  };
}

function answerFrom(text: string): SuggestionAnswer {
  const answer = parsedJson(text);
  const problem = valueAt(answer, wireFields.failure);
  return {
    isAccepted: valueAt(answer, wireFields.isSuccessful) === true,
    problem: typeof problem === 'string' ? problem : null,
  };
}

type SuggestionAnswer = { isAccepted: boolean; problem: string | null };
