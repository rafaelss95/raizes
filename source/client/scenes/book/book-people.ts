import type { Person } from '#source/client/family/family-types';
import type { Marriage } from '#source/client/family/marriages';
import type { LifeFactText } from '#source/client/panel/fact-lines';
import { cardYears } from '#source/client/family/card-dates';
import { readFactDate } from '#source/client/family/fact-dates';
import { personOf } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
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
import { firstFacts, isToldInFact, laterFacts } from '#source/client/panel/fact-lines';
import { weddingFact } from '#source/client/panel/marriage-lines';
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
import { marriageText } from '#source/client/texts/told-marriage-texts';

const NAME_SEPARATOR = ', ';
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
  const birthYear = startYear(person.birth, person.shortBirth);
  const events = [
    { text: bookTexts.born, year: birthYear },
    marriageYears(person).map((year) => ({ text: bookTexts.marries, year })),
    childIds(person.id).flatMap((id) => childBirth(id)),
    { text: bookTexts.dies, year: startYear(person.death, person.shortDeath) },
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
  const { proof } = person;
  const marriages = marriagesOf(person);
  const isListed = marriages.length > 0;
  const facts = [
    firstFacts(person).map((fact) => bookFact(person, fact)),
    filiationFact(person),
    {
      label: godparentTexts.godparents,
      note: '',
      proof: person.baptismProof ?? proof,
      text: godparentGroups(person.godparents ?? [])
        .map((group) => groupText(group))
        .join('; '),
    },
    marriagesOutsideList(person, marriages).map((told) => ({
      label: bookTexts.marriage,
      note: '',
      proof: told.proof ?? proof,
      text: told.text,
    })),
    laterFacts(person, !isListed).map((fact) => bookFact(person, fact)),
    detailsOutsideMarriages(person, isListed).flatMap((detail) =>
      isToldInFact(person, detail)
        ? []
        : [{ label: detail.label, note: '', proof, text: detail.text }],
    ),
  ].flat();
  return [facts, relativeFacts(person)].flat().filter(({ text }) => text.length > 0);
}

function bookFact(person: Person, { fact, label, note, text }: LifeFactText): PersonFact {
  return { label, note, proof: proofOf(person, fact) ?? person.proof, text };
}

function childBirth(id: string): ReadonlyArray<DatedText> {
  const { birth, isPlaceholder, shortBirth } = personOf(id);
  const year = startYear(birth, shortBirth);
  return isPlaceholder === true ? [] : [{ text: childBornText(firstName(id)), year }];
}

function filiationFact(person: Person): PersonFact {
  const { filiations = [], id } = person;
  const told = filiationState(person) == null ? [] : filiations;
  return {
    label: filiationTexts.heading,
    note: '',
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
    note: '',
    proof: proof ?? personProof,
    text: marriageText({ ...marriage, children, wedding: weddingFact(marriage).text }),
  };
}

function marriageYears(person: Person): ReadonlyArray<number | null> {
  const marriages = marriagesOf(person);
  return marriages.length === 0
    ? [startYear(person.marriage)]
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

function proofOf(person: Person, fact: LifeFact | null): Proof | null {
  const proofs: FactProofs = new Map([
    [LifeFact.BAPTISM, person.baptismProof],
    [LifeFact.BIRTH, person.birthProof],
    [LifeFact.DEATH, person.deathProof],
    [LifeFact.MARRIAGE, person.marriageProof],
  ]);
  return proofs.get(fact) ?? null;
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
    { label: bookTexts.parents, note: '', proof: parentageProof ?? proof, text: parentsText(id) },
    isListed
      ? marriages.map((marriage) => marriageFact(marriage, proof))
      : [current, former].flatMap((group) =>
          partnerGroups(id, group).map(({ ids, label }) => ({
            label,
            note: '',
            proof,
            text: namesOf(ids),
          })),
        ),
    { label: bookTexts.children, note: '', proof, text: namesOf(children) },
    { label: godparentTexts.godchildren, note: '', proof, text: godchildrenText(person) },
  ].flat();
}

function startYear(text?: string, card?: string): number | null {
  const date = readFactDate(text, card);
  return date == null || date.isApproximate ? null : date.year;
}

type DatedText = { text: string; year: number | null };

type FactProofs = ReadonlyMap<LifeFact | null, Proof | undefined>;

export type LifeEvent = { age: string; text: string; year: number };

export type PersonFact = { label: string; note: string; proof: Proof; text: string };
