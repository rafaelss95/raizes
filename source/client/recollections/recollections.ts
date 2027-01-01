import type { Person } from '#source/client/family/family-types';
import { family, isGuest, isKnownPerson, personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { ancestorDepths } from '#source/client/family/relatives';
import { GapKind } from '#source/client/questions/gap-kind';
import { gapsOf } from '#source/client/questions/gaps';
import { closeKin, hasKnown } from '#source/client/recollections/close-kin';
import {
  RecollectionKind,
  recollectionKinds,
} from '#source/client/recollections/recollection-kind';
import {
  hasTenderParentage,
  isInMourning,
  isTender,
  onlyMarriage,
} from '#source/client/recollections/tender-subjects';
import { placeIn, readFactDate } from '#source/client/scenes/timeline/timeline-facts';

const BIRTHDAY_PATTERN = /\d{2}\/\d{2}/u;
const BIRTHDAY_STEP_COUNT = 2;
const PERSON_SEPARATOR = '+';

export function recollectionsFor(viewerId: string, today: Date): ReadonlyArray<Recollection> {
  if (isGuest() || !isKnownPerson(viewerId) || isInMourning(viewerId, today)) {
    return [];
  }
  const ancestors = ancestorDepths(family().startPersonId);
  const byId = new Map<string, Recollection>();
  for (const [personId, distance] of closeKin(viewerId)) {
    const person = personOf(personId);
    if (isTender(person, today) || !hasKnown(viewerId, person, distance)) {
      continue;
    }
    const isAncestor = ancestors.has(personId);
    for (const { kind, people } of missingFacts(person, distance, today)) {
      const id = recollectionId(kind, people);
      if (!byId.has(id)) {
        byId.set(id, { distance, id, isAncestor, kind, people });
      }
    }
  }
  return [...byId.values()].toSorted(
    (one, other) =>
      Number(other.distance === 0) - Number(one.distance === 0) ||
      Number(other.isAncestor) - Number(one.isAncestor) ||
      one.distance - other.distance ||
      recollectionKinds.indexOf(one.kind) - recollectionKinds.indexOf(other.kind),
  );
}

function deceasedKinds(person: Person): ReadonlyArray<RecollectionKind> {
  const { birth, death, shortBirth } = person;
  const missing = new Set(gapsOf(person).flatMap((gap) => (gap.isUnproven ? [] : [gap.kind])));
  const hasBirth = birth != null || shortBirth.length > 0;
  return [
    missing.has(GapKind.PARENTS) && !hasTenderParentage(person) ? [RecollectionKind.PARENTS] : [],
    missing.has(GapKind.BIRTH) && !hasBirth ? [RecollectionKind.BIRTH] : [],
    missing.has(GapKind.DEATH) && death == null ? [RecollectionKind.DEATH] : [],
  ].flat();
}

function hasBirthplace({ birth = '', place = '', places = [] }: Person): boolean {
  return (
    places.some(({ fact }) => fact === LifeFact.BIRTH) ||
    [birth, place].some((text) => placeIn(text).length > 0)
  );
}

function livingKinds({ shortBirth }: Person, distance: number): ReadonlyArray<RecollectionKind> {
  return BIRTHDAY_PATTERN.test(shortBirth) || distance > BIRTHDAY_STEP_COUNT
    ? []
    : [RecollectionKind.BIRTHDAY];
}

function missingFacts(person: Person, distance: number, today: Date): ReadonlyArray<MissingFact> {
  const isDeceased = person.isDeceased === true;
  const isBirthplaceMissing = (isDeceased || distance <= 1) && !hasBirthplace(person);
  const own = [
    isDeceased ? deceasedKinds(person) : livingKinds(person, distance),
    isBirthplaceMissing ? [RecollectionKind.BIRTHPLACE] : [],
  ].flat();
  return [own.map((kind) => ({ kind, people: [person.id] })), missingWedding(person, today)].flat();
}

function missingWedding(person: Person, today: Date): ReadonlyArray<MissingFact> {
  const partner = onlyMarriage(person, today);
  if (partner == null) {
    return [];
  }
  const couple = [person, partner];
  const people = couple.map(({ id }) => id).toSorted();
  const hasDate = couple.some(({ marriage }) => readFactDate(marriage) != null);
  const hasPlace = couple.some(
    ({ marriage = '', places = [] }) =>
      placeIn(marriage).length > 0 || places.some(({ fact }) => fact === LifeFact.MARRIAGE),
  );
  return [
    hasDate ? [] : [{ kind: RecollectionKind.WEDDING, people }],
    hasPlace ? [] : [{ kind: RecollectionKind.WEDDING_PLACE, people }],
  ].flat();
}

function recollectionId(kind: RecollectionKind, people: ReadonlyArray<string>): string {
  return `${kind}:${people.join(PERSON_SEPARATOR)}`;
}

type MissingFact = { kind: RecollectionKind; people: ReadonlyArray<string> };

export type Recollection = MissingFact & RecollectionPlace;

type RecollectionPlace = { distance: number; id: string; isAncestor: boolean };
