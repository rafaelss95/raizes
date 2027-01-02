import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { FactDate } from '#source/client/family/fact-dates';
import type { Person } from '#source/client/family/family-types';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { withRemark } from '#source/client/discoveries/record-remarks';
import { ageBetween } from '#source/client/family/ages';
import { readFactDate } from '#source/client/family/fact-dates';
import { family } from '#source/client/family/family-store';
import { LifeFact, Proof, RecordName } from '#source/client/family/family-types';
import { isWeakLevel, levelOf, LinkLevel } from '#source/client/family/link-level';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { listedText } from '#source/client/texts/joined-text';
import { greatest, least } from '#source/domain/extremes';

const MONTH_COUNT = 12;
const MONTH_SPAN = 40;
const YEAR_SPAN = 20;
const { records } = discoveriesTexts;

function birthOf({ baptism, birth, shortBirth }: Person): BirthDate | null {
  const birthDate = readFactDate(birth, shortBirth);
  const date = birthDate ?? readFactDate(baptism);
  return date == null ? null : { ...date, isFromBaptism: birthDate == null };
}

export function deceasedPeople(): ReadonlyArray<Person> {
  return family().people.filter(({ isDeceased }) => isDeceased === true);
}

export function longestLifeCards(): ReadonlyArray<DiscoveryCard> {
  const lives = deceasedPeople().flatMap((person) => lifeOf(person) ?? []);
  const longest = longestOf(lives);
  const documented = longestOf(lives.filter((life) => isDocumented(life)));
  const isSame = longest.every((life) => isDocumented(life));
  return [
    longest.length === 0 ? [] : [lifeCard(records.longestLife, longest)],
    isSame || documented.length === 0 ? [] : [lifeCard(records.documentedLife, documented)],
  ].flat();
}

export function nearestBirthOf(person: Person): BirthDate | null {
  const birth = birthOf(person);
  const baptism = readFactDate(person.baptism);
  const isBaptismCloser = birth?.day === 0 && baptism != null && baptism.year === birth.year;
  return isBaptismCloser ? { ...baptism, isFromBaptism: true } : birth;
}

export function oldestBirthCards(): ReadonlyArray<DiscoveryCard> {
  const births = deceasedPeople().flatMap((person) => {
    const date = birthOf(person);
    return date == null ? [] : [{ date, person }];
  });
  const holders = oldestOf(births);
  const [only] = holders.length === 1 ? holders : [];
  const [first] = holders;
  if (first == null) {
    return [];
  }
  const people = holders.map(({ person }) => person);
  const place = only?.person.places?.find(({ fact }) => fact === LifeFact.BIRTH)?.place;
  const card = {
    label: records.oldestBirth,
    personIds: people.map(({ id }) => id),
    text: place == null ? '' : `${place}.`,
    title: discoveriesTexts.titled(
      listedText(people.map(({ name }) => name)),
      String(first.date.year),
    ),
    warnings: [...new Set(holders.flatMap(({ date, person }) => birthWarnings(person, date)))],
  };
  return [cardOf(withRemark(card, RecordName.OLDEST_BIRTH, only?.person.id ?? null))];
}

function birthWarnings(
  { birthProof, proof }: Person,
  { isApproximate, isFromBaptism }: BirthDate,
): ReadonlyArray<string> {
  if (isFromBaptism) {
    return [discoveriesTexts.baptismBirth];
  }
  const known = birthProof ?? proof;
  const isFromBook = known === Proof.BOOK;
  const isProbable = isWeakLevel(levelOf(known));
  if (isProbable) {
    return [isFromBook ? discoveriesTexts.bookBirth : discoveriesTexts.probableBirth];
  }
  return isApproximate ? [discoveriesTexts.approximateBirth] : [];
}

function firstDay({ day, isFromBaptism, month, year }: BirthDate): number {
  return isFromBaptism ? dayNumber(year, 0, 0) : dayNumber(year, month, day);
}

function dayNumber(year: number, month: number, day: number): number {
  return (year * YEAR_SPAN + month) * MONTH_SPAN + day;
}

function isDocumented({ isApproximate, proofs }: Life): boolean {
  return !isApproximate && proofs.every((proof) => levelOf(proof) === LinkLevel.DOCUMENT);
}

function lastDay({ day, month, year }: BirthDate): number {
  return dayNumber(year, month === 0 ? MONTH_COUNT : month, day === 0 ? MONTH_SPAN - 1 : day);
}

function lifeCard(label: string, lives: ReadonlyArray<Life>): DiscoveryCard {
  const people = lives.map(({ person }) => person);
  const [first] = lives;
  const isApproximate = lives.some((life) => life.isApproximate);
  const age = discoveriesTexts.ageText(first?.age ?? 0, isApproximate);
  const { yearText } = discoveriesTexts;
  const texts = lives.map(({ birth, death, person }) =>
    discoveriesTexts.life(
      person.name,
      yearText(birth.year, birth.isApproximate),
      yearText(death.year, death.isApproximate),
    ),
  );
  const card = {
    label,
    personIds: people.map(({ id }) => id),
    text: texts.join(' '),
    title: discoveriesTexts.titled(listedText(people.map(({ name }) => name)), age),
    warnings: lifeWarnings(lives),
  };
  const [onlyPerson] = people.length === 1 ? people : [];
  return cardOf(withRemark(card, RecordName.LONGEST_LIFE, onlyPerson?.id ?? null));
}

function lifeOf(person: Person): Life | null {
  const { birth: birthText, birthProof, death: deathText, deathProof, proof } = person;
  const birth = readFactDate(birthText, person.shortBirth);
  const death = readFactDate(deathText, person.shortDeath);
  if (birth == null || death == null) {
    return null;
  }
  const exactAge = birth.isApproximate || death.isApproximate ? null : ageBetween(birth, death);
  return {
    age: exactAge ?? death.year - birth.year,
    birth,
    death,
    isApproximate: exactAge == null,
    person,
    proofs: [birthProof ?? proof, deathProof ?? proof],
  };
}

function lifeWarnings(lives: ReadonlyArray<Life>): ReadonlyArray<string> {
  const proofs = lives.flatMap((life) => life.proofs);
  if (proofs.includes(Proof.BOOK)) {
    return [discoveriesTexts.bookAge];
  }
  if (proofs.some((proof) => isWeakLevel(levelOf(proof)))) {
    return [discoveriesTexts.probableAge];
  }
  return lives.some(({ isApproximate }) => isApproximate) ? [discoveriesTexts.approximateAge] : [];
}

function longestOf(lives: ReadonlyArray<Life>): ReadonlyArray<Life> {
  const longest = greatest(lives.map(({ age }) => age));
  return lives.filter(({ age }) => age === longest);
}

function oldestOf(births: ReadonlyArray<Birth>): ReadonlyArray<Birth> {
  const limit = least(births.map(({ date }) => lastDay(date)));
  return births.filter(({ date }) => firstDay(date) <= limit);
}

type Birth = { date: BirthDate; person: Person };

type BirthDate = BirthSource & FactDate;

type BirthSource = { isFromBaptism: boolean };

type Life = {
  age: number;
  birth: FactDate;
  death: FactDate;
  isApproximate: boolean;
  person: Person;
  proofs: ReadonlyArray<Proof>;
};
