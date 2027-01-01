import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import type { Marriage } from '#source/client/family/marriages';
import { cardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { filiationState } from '#source/client/family/filiation';
import { godparentGroups, groupText } from '#source/client/family/godparent-groups';
import { godchildrenOf, godparentName } from '#source/client/family/godparents';
import { isWeakLevel, parentageLevel, weakLevelBetween } from '#source/client/family/link-level';
import {
  childrenOutsideMarriages,
  marriagesOf,
  marriagesOutsideList,
} from '#source/client/family/marriages';
import { firstName } from '#source/client/family/names';
import { partnerGroups } from '#source/client/family/partner-groups';
import {
  areFormerSpouses,
  byGender,
  childIds,
  parentIds,
  partnerIds,
} from '#source/client/family/relatives';
import { detailsOutsideMarriages } from '#source/client/family/told-marriages';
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
import { filiationTexts } from '#source/client/texts/filiation-texts';
import { godparentTexts, godparentWithRemark } from '#source/client/texts/godparent-texts';
import { marriageText } from '#source/client/texts/marriage-list-texts';

const NAME_SEPARATOR = ', ';
const START_YEAR_PATTERN = /^(?:\d\d\/\d\d\/)?(\d{4})/u;
const withoutDates = new Set([cardCopy.full.deceasedWithoutDate, cardCopy.full.withoutDate]);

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
    marriageYears(person).map((year) => ({ text: bookTexts.marries, year })),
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
  const { baptism = '', proof } = person;
  const marriages = marriagesOf(person);
  const isListed = marriages.length > 0;
  const { baptismProof, deathProof } = person;
  const { registry = '', shortDeath = '' } = person;
  const facts = [
    { label: bookTexts.registry, proof, text: registry },
    birthFact(person),
    filiationFact(person),
    { label: bookTexts.baptism, proof: baptismProof ?? proof, text: baptism },
    {
      label: godparentTexts.godparents,
      proof: baptismProof ?? proof,
      text: godparentGroups(person.godparents ?? [])
        .map((group) => groupText(group))
        .join('; '),
    },
    isListed ? [] : singleMarriageFact(person),
    marriagesOutsideList(person, marriages).map((told) => ({
      label: bookTexts.marriage,
      proof: told.proof ?? proof,
      text: told.text,
    })),
    { label: bookTexts.death, proof: deathProof ?? proof, text: person.death ?? shortDeath },
    detailsOutsideMarriages(person, isListed).map(({ label, text }) => ({ label, proof, text })),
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

function filiationFact(person: Person): PersonFact {
  const { filiations = [], id } = person;
  const told = filiationState(person) == null ? [] : filiations;
  return {
    label: filiationTexts.heading,
    proof: Proof.ORIGINAL,
    text: told
      .map(({ paper, told: word }) =>
        filiationTexts.toldIn(byGender(id, filiationTexts.words[word]), paper),
      )
      .join('; '),
  };
}

function godchildrenText(person: Person): string {
  return godchildrenOf(person)
    .map((godchild) => godparentWithRemark(godparentName(godchild), godchild))
    .join('; ');
}

function marriageFact(marriage: Marriage, personProof: Proof): PersonFact {
  const { label, proof } = marriage;
  const children = namesOf(marriage.childIds);
  return {
    label,
    proof: proof ?? personProof,
    text: marriageText(Object.assign(structuredClone(marriage), { children })),
  };
}

function marriageYears(person: Person): ReadonlyArray<number | null> {
  const marriages = marriagesOf(person);
  return marriages.length === 0
    ? [startYear(person.marriage ?? '')]
    : marriages.flatMap(({ isUnion, proof, year }) =>
        isUnion || proof === Proof.PROBABLE ? [] : [year],
      );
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
  const { familyParent, strongerParent } = personOf(id);
  if (isWeakLevel(level) && (familyParent ?? strongerParent) != null) {
    return parentIds(id)
      .map((parentId) => {
        const weakLevel = weakLevelBetween(parentId, id);
        const name = namesOf([parentId]);
        return weakLevel == null ? name : parentsWithLevel(name, confidenceTexts.levels[weakLevel]);
      })
      .join(NAME_SEPARATOR);
  }
  return names.length === 0 || level == null
    ? names
    : parentsWithLevel(names, confidenceTexts.levels[level]);
}

function relativeFacts(person: Person): ReadonlyArray<PersonFact> {
  const { id, parentageProof, proof } = person;
  const marriages = marriagesOf(person);
  const isListed = marriages.length > 0;
  const children = isListed ? childrenOutsideMarriages(person, marriages) : childIds(id);
  const partners = partnerIds(id);
  const former = partners.filter((partner) => areFormerSpouses(id, partner));
  const current = partners.filter((partner) => !former.includes(partner));
  return [
    { label: bookTexts.parents, proof: parentageProof ?? proof, text: parentsText(id) },
    isListed
      ? marriages.map((marriage) => marriageFact(marriage, proof))
      : [current, former].flatMap((group) =>
          partnerGroups(id, group).map(({ ids, label }) => ({ label, proof, text: namesOf(ids) })),
        ),
    { label: bookTexts.children, proof, text: namesOf(children) },
    { label: godparentTexts.godchildren, proof, text: godchildrenText(person) },
  ].flat();
}

function singleMarriageFact({ marriage = '', marriageProof, proof }: Person): PersonFact {
  return { label: bookTexts.marriage, proof: marriageProof ?? proof, text: marriage };
}

function startYear(text: string): number | null {
  const year = START_YEAR_PATTERN.exec(text)?.at(1);
  return year == null ? null : numberOrNull(year);
}

type DatedText = { text: string; year: number | null };

export type LifeEvent = { age: string; text: string; year: number };

export type PersonFact = { label: string; proof: Proof; text: string };
