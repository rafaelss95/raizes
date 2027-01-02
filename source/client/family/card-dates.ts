import type { Person } from '#source/client/family/family-types';
import type { CardForm } from '#source/client/texts/card-texts';
import { knownYear } from '#source/client/family/known-year';
import { byGender } from '#source/client/family/relatives';
import { momentIn } from '#source/client/family/written-moment';
import { cardCopy } from '#source/client/texts/card-texts';
import { yearText } from '#source/client/texts/written-moment-texts';

const YEAR_PATTERN = /~?\d{4}/u;

export function cardYears(person: Person): string {
  return yearsIn(person, cardCopy.full);
}

export function shortCardYears(person: Person): string {
  return yearsIn(person, cardCopy.short);
}

function yearOf(card: string, text: string | undefined): string | null {
  const moment = momentIn(text);
  return YEAR_PATTERN.exec(card)?.at(0) ?? (moment == null ? null : yearText(moment));
}

function yearsIn(person: Person, form: CardForm): string {
  const birthDate = person.shortBirth.replace(cardCopy.birthPrefix, '');
  const birth = yearOf(birthDate, person.birth);
  if (person.isDeceased !== true) {
    return birthDate.length === 0 ? form.withoutDate : form.living(birth ?? birthDate);
  }
  const death = yearOf(person.shortDeath ?? '', person.death);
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
