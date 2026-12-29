import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import { cardYears } from '#source/client/family/card-dates';
import { findPerson, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { firstName } from '#source/client/family/names';
import { childIds, parentIds, partnerIds } from '#source/client/family/relatives';
import { birthLabel } from '#source/client/panel/facts';
import { isDeceased, printableTexts } from '#source/client/scenes/book/book-privacy';
import { bookColors } from '#source/client/scenes/book/book-types';
import { ageText, bookTexts, childBornText } from '#source/client/texts/book-texts';
import { cardCopy } from '#source/client/texts/card-texts';

const NAME_SEPARATOR = ', ';
const START_YEAR_PATTERN = /^(?:\d\d\/\d\d\/)?(\d{4})/u;

export function bookProofColor(proof: Proof): string {
  switch (proof) {
    case Proof.BOOK:
      return bookColors.faint;
    case Proof.CERTIFICATE:
      return bookColors.success;
    case Proof.DOCUMENT:
    case Proof.FAMILY:
      return bookColors.faint;
    case Proof.INDEXED:
      return bookColors.warning;
    case Proof.ORIGINAL:
      return bookColors.success;
  }
}

export function bookYears(person: Person): string | null {
  if (!isDeceased(person)) {
    return null;
  }
  const years = cardYears(person);
  return years === cardCopy.deceasedWithoutDate ? null : years;
}

export function lifeEvents(person: Person): ReadonlyArray<LifeEvent> {
  const birthYear = startYear(person.shortBirth.replace(cardCopy.birthPrefix, ''));
  const events = [
    { text: bookTexts.born, year: birthYear },
    { text: bookTexts.marries, year: startYear(marriageOf(person)) },
    childIds(person.id).flatMap((id) => childBirth(id)),
    { text: bookTexts.dies, year: startYear(person.shortDeath ?? '') },
  ].flat();
  return events
    .flatMap(({ text, year }) => {
      if (year == null) {
        return [];
      }
      const age = birthYear == null || year === birthYear ? '' : ageText(year - birthYear);
      return [{ age, text, year }];
    })
    .toSorted((one, other) => one.year - other.year);
}

export function personFacts(person: Person): ReadonlyArray<PersonFact> {
  const { baptism = '', birthProof, deathProof, details = [], id, parentageProof, proof } = person;
  const { registry = '', shortBirth, shortDeath = '' } = person;
  const birth = person.birth ?? shortBirth.replace(cardCopy.birthPrefix, '');
  const facts = [
    { label: bookTexts.registry, proof, text: registry },
    { label: birthLabel(person), proof: birthProof ?? proof, text: birth },
    { label: bookTexts.baptism, proof, text: baptism },
    { label: bookTexts.marriage, proof, text: marriageOf(person) },
    { label: bookTexts.death, proof: deathProof ?? proof, text: person.death ?? shortDeath },
    details.map(({ label, text }) => ({ label, proof, text })),
  ].flat();
  const relatives = [
    { label: bookTexts.parents, proof: parentageProof ?? proof, text: namesOf(parentIds(id)) },
    { label: bookTexts.spouse, proof, text: namesOf(partnerIds(id)) },
    { label: bookTexts.children, proof, text: namesOf(childIds(id)) },
  ];
  return [
    facts.filter(({ text }) => printableTexts([text]).length > 0),
    relatives.filter(({ text }) => text.length > 0),
  ].flat();
}

function childBirth(id: string): ReadonlyArray<DatedText> {
  const child = personOf(id);
  const year = startYear(child.shortBirth.replace(cardCopy.birthPrefix, ''));
  return isDeceased(child) ? [{ text: childBornText(firstName(id)), year }] : [];
}

function marriageOf({ id, marriage = '' }: Person): string {
  return partnerIds(id).every((partner) => isDeceased(findPerson(partner))) ? marriage : '';
}

function namesOf(ids: ReadonlyArray<string>): string {
  const names = ids.flatMap((id) => {
    const { isPlaceholder, name } = personOf(id);
    return isPlaceholder === true ? [] : [name];
  });
  return names.join(NAME_SEPARATOR);
}

function startYear(text: string): number | null {
  const year = START_YEAR_PATTERN.exec(text)?.at(1);
  return year == null ? null : numberOrNull(year);
}

type DatedText = { text: string; year: number | null };

export type LifeEvent = { age: string; text: string; year: number };

export type PersonFact = { label: string; proof: Proof; text: string };
