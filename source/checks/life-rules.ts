import type { Family, Person } from '#source/client/family/family-types';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { knownPlace } from '#source/client/family/known-places';
import { momentIn, yearOf } from '#source/client/family/written-moment';
import { writtenPlaceTexts } from '#source/client/texts/written-place-texts';

const LONGEST_LIFE_IN_YEARS = 100;
const NOTE_START = '(';
const SEPARATOR = ', ';
const facts = [LifeFact.BAPTISM, LifeFact.BIRTH, LifeFact.DEATH, LifeFact.MARRIAGE] as const;
const proofFields = {
  [LifeFact.BAPTISM]: 'baptismProof',
  [LifeFact.BIRTH]: 'birthProof',
  [LifeFact.DEATH]: 'deathProof',
  [LifeFact.MARRIAGE]: 'marriageProof',
} as const satisfies Record<(typeof facts)[number], keyof Person>;
const paperProofs: ReadonlySet<Proof | undefined> = new Set([
  Proof.CERTIFICATE,
  Proof.DOCUMENT,
  Proof.INDEXED,
  Proof.ORIGINAL,
]);

export function lifeProblems({ people, places }: Family, year: number): ReadonlyArray<string> {
  return people.flatMap((person, index) => {
    const place = `Person ${String(index + 1)} of the family data`;
    return [
      hasOpenDeath(person) ? `${place} has a death and is not marked as deceased` : [],
      isPerhapsAlive(person, year)
        ? `${place} is marked as deceased without a death, and may be alive`
        : [],
      facts.flatMap((fact) =>
        [
          isUnsourced(person, fact)
            ? [`${place} has a ${fact} proven by a paper that is not named`]
            : [],
          citiesIn(person[fact]).every((city) => knownPlace(places, city) != null)
            ? []
            : [`${place} has a ${fact} in a city that is not in the places of the map`],
        ].flat(),
      ),
    ].flat();
  });
}

function citiesIn(text = ''): ReadonlyArray<string> {
  const [fact = ''] = text.split(NOTE_START);
  return fact.split(SEPARATOR).flatMap((part) => {
    const place = part.trim().replace(writtenPlaceTexts.startPattern, '');
    const { city, state } = writtenPlaceTexts.cityPattern.exec(place)?.groups ?? {};
    return city == null || state == null ? [] : [writtenPlaceTexts.brazilianCity(city, state)];
  });
}

function hasOpenDeath({ death, isDeceased }: Person): boolean {
  return death != null && isDeceased !== true;
}

function isPerhapsAlive({ birth, death, isDeceased }: Person, year: number): boolean {
  const moment = momentIn(birth);
  return (
    isDeceased === true &&
    death == null &&
    moment != null &&
    yearOf(moment) > year - LONGEST_LIFE_IN_YEARS
  );
}

function isUnsourced(person: Person, fact: (typeof facts)[number]): boolean {
  return (
    paperProofs.has(person[proofFields[fact]]) && (person.factSources?.[fact] ?? []).length === 0
  );
}
