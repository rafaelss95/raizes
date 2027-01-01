import type { Recollection } from '#source/client/recollections/recollections';
import { BloodKind, bloodRelation } from '#source/client/family/blood-kinship';
import { personOf } from '#source/client/family/family-store';
import { Sex } from '#source/client/family/family-types';
import { kinshipOf, partnerKinWord } from '#source/client/family/kinship';
import { firstName, nameWithSurname } from '#source/client/family/names';
import {
  ancestorDepths,
  byGender,
  isFemale,
  parentIds,
  partnerIds,
} from '#source/client/family/relatives';
import { RecollectionKind } from '#source/client/recollections/recollection-kind';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipInSentence } from '#source/client/texts/kinship-words';
import {
  coupleText,
  ownWeddingText,
  questionText,
  relativeText,
  subjectText,
  VIEWER_TEXT,
} from '#source/client/texts/recollection-texts';

export function questionFor(viewerId: string, { kind, people }: Recollection): string {
  switch (kind) {
    case RecollectionKind.BIRTH:
    case RecollectionKind.BIRTHDAY:
    case RecollectionKind.BIRTHPLACE:
    case RecollectionKind.DEATH:
    case RecollectionKind.PARENTS:
      return questionText(kind, people.map((id) => whoText(viewerId, id)).join(''));
    case RecollectionKind.WEDDING:
    case RecollectionKind.WEDDING_PLACE:
      return questionText(kind, weddingText(viewerId, people));
  }
}

export function subjectFor({ kind, people }: Recollection): string {
  const names = manFirst(people).map((id) =>
    people.length === 1 ? personOf(id).name : nameWithSurname(id),
  );
  return subjectText(kind, names);
}

function kinWord(viewerId: string, id: string): string | null {
  const relation = bloodRelation(viewerId, id);
  if (relation != null) {
    const isSibling = relation.kind === BloodKind.SIBLING;
    return isSibling ? byGender(id, kinshipCopy.sibling) : kinshipInSentence(relation.kinship);
  }
  const partners = partnerIds(viewerId);
  if (partners.includes(id)) {
    return partnerKinWord(viewerId, id);
  }
  const isParentInLaw = partners.some((partner) => parentIds(partner).includes(id));
  return isParentInLaw ? kinshipInSentence(kinshipOf(viewerId, id)) : null;
}

function manFirst(people: ReadonlyArray<string>): ReadonlyArray<string> {
  return people.toSorted(
    (one, other) =>
      Number(personOf(other).sex === Sex.MALE) - Number(personOf(one).sex === Sex.MALE),
  );
}

function weddingText(viewerId: string, people: ReadonlyArray<string>): string {
  const partner = people.find((id) => id !== viewerId);
  if (people.includes(viewerId) && partner != null) {
    return ownWeddingText(firstName(partner));
  }
  const couple = manFirst(people);
  const depths = couple.map((id) => ancestorDepths(viewerId).get(id) ?? null);
  const [depth = null] = depths;
  const isSharedDepth = depths.every((other) => other === depth);
  return coupleText(
    couple.map((id) => firstName(id)),
    isSharedDepth ? depth : null,
  );
}

function whoText(viewerId: string, id: string): string {
  if (viewerId === id) {
    return VIEWER_TEXT;
  }
  const word = kinWord(viewerId, id);
  return word == null || personOf(id).sex == null
    ? nameWithSurname(id)
    : relativeText(word, isFemale(id), firstName(id));
}
