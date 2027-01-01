import type { Person } from '#source/client/family/family-types';
import { findPerson, isGuest, isKnownPerson, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { childIds, partnerIds } from '#source/client/family/relatives';
import { GapKind } from '#source/client/questions/gap-kind';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';

const documentProofs: ReadonlySet<Proof> = new Set([
  Proof.CERTIFICATE,
  Proof.DOCUMENT,
  Proof.ORIGINAL,
]);

export function deceasedIds(ids: ReadonlyArray<string | undefined>): ReadonlyArray<string> {
  return ids.flatMap((id) => {
    const person = findPerson(id);
    return person?.isDeceased === true ? [person.id] : [];
  });
}

export function gapsOf(person: Person): ReadonlyArray<Gap> {
  const { birth, birthProof, death, deathProof, shortBirth, shortDeath } = person;
  return [
    parentsGap(person),
    dateGap(GapKind.BIRTH, { card: shortBirth, proof: birthProof, text: birth }),
    marriageGap(person),
    dateGap(GapKind.DEATH, { card: shortDeath, proof: deathProof, text: death }),
  ].flat();
}

function dateGap(kind: GapKind, { card, proof, text }: WrittenDate): ReadonlyArray<Gap> {
  const date = readFactDate(text, card);
  if (date == null || date.day === 0) {
    return [{ isUnproven: false, kind }];
  }
  return proof != null && documentProofs.has(proof) ? [] : [{ isUnproven: true, kind }];
}

function hasCouple({ id }: Person): boolean {
  return partnerIds(id).length > 0 || childIds(id).length > 0;
}

function hasHiddenMarriage({ id }: Person): boolean {
  const partners = partnerIds(id);
  return isGuest() && deceasedIds(partners).length < partners.length;
}

function marriageGap(person: Person): ReadonlyArray<Gap> {
  if (!hasCouple(person) || hasHiddenMarriage(person)) {
    return [];
  }
  const weddings = [person, ...partnerIds(person.id).map((id) => personOf(id))];
  const gaps = weddings.map(({ marriage, marriageProof }) =>
    dateGap(GapKind.MARRIAGE, { card: '', proof: marriageProof, text: marriage }),
  );
  if (gaps.some((gapParts) => gapParts.length === 0)) {
    return [];
  }
  return gaps.find((gapParts) => gapParts.some(({ isUnproven }) => isUnproven)) ?? gaps.at(0) ?? [];
}

function parentsGap(person: Person): ReadonlyArray<Gap> {
  const { father, isMotherUndisclosed, mother, parentageProof, proof } = person;
  const hasFather = isKnownPerson(father);
  const hasMother = isKnownPerson(mother);
  if (!hasFather && !hasMother) {
    return [{ isUnproven: false, kind: GapKind.PARENTS }];
  } else if (!hasFather) {
    return [{ isUnproven: false, kind: GapKind.FATHER }];
  } else if (!hasMother) {
    return isMotherUndisclosed === true ? [] : [{ isUnproven: false, kind: GapKind.MOTHER }];
  }
  const known = parentageProof ?? proof;
  const isProven = known === Proof.FAMILY || documentProofs.has(known);
  return isProven || deceasedIds([father, mother]).length === 0
    ? []
    : [{ isUnproven: true, kind: GapKind.PARENTAGE }];
}

export type Gap = { isUnproven: boolean; kind: GapKind };

type WrittenDate = { card: string | undefined; proof: Proof | undefined; text: string | undefined };
