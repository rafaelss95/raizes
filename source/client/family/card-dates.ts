import type { Person } from '#source/client/family/family-types';
import { cardCopy } from '#source/client/texts/card-texts';

const BIRTH_PREFIX_PATTERN = /^n\. /u;
const FULL_DATE_PATTERN = /\d\d\/\d\d\/(\d{4})/u;
const YEAR_PATTERN = /~?\d{4}/u;

export function cardYears(person: Person): string {
  const { birth, death } = datesOf(person);
  if (birth.length > 0 && death.length > 0) {
    return cardCopy.lifespan(yearOf(birth), yearOf(death));
  }
  if (birth.length > 0) {
    return person.isDeceased === true
      ? cardCopy.deceasedWithBirth(yearOf(birth))
      : cardCopy.birth(birth);
  }
  if (death.length > 0) {
    return cardCopy.death(yearOf(death));
  }
  return person.isDeceased === true ? cardCopy.deceasedWithoutDate : cardCopy.withoutDate;
}

export function shortCardYears(person: Person): string {
  const { birth, death } = datesOf(person);
  if (birth.length > 0 && death.length > 0) {
    return cardCopy.shortLifespan(yearOf(birth), yearOf(death));
  }
  if (birth.length > 0) {
    const date = person.isDeceased === true ? yearOf(birth) : birth;
    return cardCopy.birth(date.replace(FULL_DATE_PATTERN, '$1'));
  }
  if (death.length > 0) {
    return cardCopy.death(yearOf(death));
  }
  return person.isDeceased === true ? cardCopy.shortDeceasedWithoutDate : cardCopy.shortWithoutDate;
}

function datesOf(person: Person): CardDates {
  return {
    birth: person.shortBirth.replace(BIRTH_PREFIX_PATTERN, ''),
    death: person.shortDeath ?? '',
  };
}

function yearOf(text: string): string {
  return YEAR_PATTERN.exec(text)?.at(0) ?? text;
}

type CardDates = { birth: string; death: string };
