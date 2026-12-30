import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import { cardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { parentageLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { partnerGroups } from '#source/client/family/partner-groups';
import { areFormerSpouses, childIds, parentIds, partnerIds } from '#source/client/family/relatives';
import { birthLabel } from '#source/client/panel/facts';
import { bookColors } from '#source/client/scenes/book/book-types';
import {
  ageText,
  bookTexts,
  childBornText,
  parentsWithLevel,
} from '#source/client/texts/book-texts';
import { cardCopy } from '#source/client/texts/card-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

const NAME_SEPARATOR = ', ';
const START_YEAR_PATTERN = /^(?:\d\d\/\d\d\/)?(\d{4})/u;
const withoutDates = new Set([cardCopy.deceasedWithoutDate, cardCopy.withoutDate]);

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
    case Proof.PROBABLE:
      return bookColors.warning;
  }
}

export function bookYears(person: Person): string | null {
  const years = cardYears(person);
  return withoutDates.has(years) ? null : years;
}

export function lifeEvents(person: Person): ReadonlyArray<LifeEvent> {
  const birthYear = startYear(person.shortBirth.replace(cardCopy.birthPrefix, ''));
  const events = [
    { text: bookTexts.born, year: birthYear },
    { text: bookTexts.marries, year: startYear(person.marriage ?? '') },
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
  const { baptism = '', details = [], marriage = '', proof } = person;
  const { baptismProof, deathProof, marriageProof } = person;
  const { registry = '', shortDeath = '' } = person;
  const facts = [
    { label: bookTexts.registry, proof, text: registry },
    birthFact(person),
    { label: bookTexts.baptism, proof: baptismProof ?? proof, text: baptism },
    { label: bookTexts.marriage, proof: marriageProof ?? proof, text: marriage },
    { label: bookTexts.death, proof: deathProof ?? proof, text: person.death ?? shortDeath },
    details.map(({ label, text }) => ({ label, proof, text })),
  ].flat();
  return [facts, relativeFacts(person)].flat().filter(({ text }) => text.length > 0);
}

function birthFact(person: Person): PersonFact {
  const { birthProof, proof, shortBirth } = person;
  const text = person.birth ?? shortBirth.replace(cardCopy.birthPrefix, '');
  return { label: birthLabel(person), proof: birthProof ?? proof, text };
}

function childBirth(id: string): ReadonlyArray<DatedText> {
  const { isPlaceholder, shortBirth } = personOf(id);
  const year = startYear(shortBirth.replace(cardCopy.birthPrefix, ''));
  return isPlaceholder === true ? [] : [{ text: childBornText(firstName(id)), year }];
}

function namesOf(ids: ReadonlyArray<string>): string {
  const names = ids.flatMap((id) => {
    const { isPlaceholder, name } = personOf(id);
    return isPlaceholder === true ? [] : [name];
  });
  return names.join(NAME_SEPARATOR);
}

function parentsText(id: string): string {
  const names = namesOf(parentIds(id));
  const level = parentageLevel(id);
  return names.length === 0 || level == null
    ? names
    : parentsWithLevel(names, confidenceTexts.levels[level]);
}

function relativeFacts({ id, parentageProof, proof }: Person): ReadonlyArray<PersonFact> {
  const partners = partnerIds(id);
  const former = partners.filter((partner) => areFormerSpouses(id, partner));
  const current = partners.filter((partner) => !former.includes(partner));
  return [
    { label: bookTexts.parents, proof: parentageProof ?? proof, text: parentsText(id) },
    [current, former].flatMap((group) =>
      partnerGroups(id, group).map(({ ids, label }) => ({ label, proof, text: namesOf(ids) })),
    ),
    { label: bookTexts.children, proof, text: namesOf(childIds(id)) },
  ].flat();
}

function startYear(text: string): number | null {
  const year = START_YEAR_PATTERN.exec(text)?.at(1);
  return year == null ? null : numberOrNull(year);
}

type DatedText = { text: string; year: number | null };

export type LifeEvent = { age: string; text: string; year: number };

export type PersonFact = { label: string; proof: Proof; text: string };
