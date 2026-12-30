import type { Person } from '#source/client/family/family-types';
import type { CardForm } from '#source/client/texts/card-texts';
import { knownYear } from '#source/client/family/known-year';
import { byGender } from '#source/client/family/relatives';
import { cardCopy } from '#source/client/texts/card-texts';

const YEAR_PATTERN = /~?\d{4}/u;

export function cardYears(person: Person): string {
  return yearsIn(person, cardCopy.full);
}

export function shortCardYears(person: Person): string {
  return yearsIn(person, cardCopy.short);
}

function yearOf(text: string): string | null {
  return YEAR_PATTERN.exec(text)?.at(0) ?? null;
}

function yearsIn(person: Person, form: CardForm): string {
  const birthDate = person.shortBirth.replace(cardCopy.birthPrefix, '');
  const birth = yearOf(birthDate);
  if (person.isDeceased !== true) {
    return birthDate.length === 0 ? form.withoutDate : form.living(birth ?? birthDate);
  }
  const death = yearOf(person.shortDeath ?? '');
  if (birth != null) {
    return form.lifespan(birth, death ?? '');
  } else if (death != null) {
    return form.deathOnly(death);
  }
  const citation = knownYear(person);
  return citation == null
    ? form.deceasedWithoutDate
    : form.citation(byGender(person.id, cardCopy.citedWords), citation);
}
