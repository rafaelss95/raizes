import { inBirthOrder } from '#source/client/family/birth-order';
import { rememberedByFamily, rememberedByPerson } from '#source/client/family/family-memory';
import { family, findPerson, isKnownPerson, personOf } from '#source/client/family/family-store';
import { RelationshipKind, Sex } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';

const UNKNOWN_PARENTS_PREFIX = 'parents of ';
const childIdsByParent = rememberedByFamily(() => {
  const children = new Map<string, string[]>();
  for (const { father, id, mother } of inBirthOrder(family().people)) {
    for (const parent of new Set([father, mother])) {
      if (parent == null) {
        continue;
      }
      children.set(parent, [children.get(parent) ?? [], id].flat());
    }
  }
  return children;
});
export const ancestorDepths = rememberedByPerson((id) => depthsFrom(id, parentIds));
export const ancestorDepthsWithSiblings = rememberedByPerson((id) => {
  const depths = new Map(ancestorDepths(id));
  for (const [ancestorId, depth] of ancestorDepths(id)) {
    const siblings = siblingsWithoutParents(ancestorId);
    if (siblings.length > 0) {
      const names = [ancestorId, ...siblings].toSorted().join('+');
      const parents = `${UNKNOWN_PARENTS_PREFIX}${names}`;
      depths.set(parents, Math.min(depths.get(parents) ?? Infinity, depth + 1));
    }
  }
  return depths;
});
export const descendantDepths = rememberedByPerson((id) => depthsFrom(id, childIds));
const tellingPartners = rememberedByFamily(() =>
  groupedBy(
    family().people.flatMap(({ id, relationships }) =>
      relationships.map(({ partnerId }) => ({ id, partnerId })),
    ),
    ({ partnerId }) => partnerId,
  ),
);
export const partnerIds = rememberedByPerson((id): ReadonlyArray<string> => {
  const person = findPerson(id);
  if (person == null) {
    return [];
  }
  const own = person.relationships.flatMap(({ partnerId }) =>
    isKnownPerson(partnerId) ? [partnerId] : [],
  );
  const others = tellingPartners().get(id) ?? [];
  return [...new Set([own, others.map((other) => other.id)].flat())];
});
export const coupleIds = rememberedByPerson((id): ReadonlyArray<string> => {
  const otherParents = childIds(id).flatMap((child) => parentIds(child));
  return [...new Set([partnerIds(id), otherParents].flat())].filter((other) => other !== id);
});

export function idsInBirthOrder(ids: ReadonlyArray<string>): ReadonlyArray<string> {
  return inBirthOrder(ids.map((id) => personOf(id))).map(({ id }) => id);
}

export function areCompanions(first: string, second: string): boolean {
  return hasRelationship(first, second, RelationshipKind.COMPANION);
}

export function areFormerSpouses(first: string, second: string): boolean {
  return hasRelationship(first, second, RelationshipKind.FORMER_SPOUSE);
}

export function areSpouses(first: string, second: string): boolean {
  return hasRelationship(first, second, RelationshipKind.SPOUSE);
}

export function byGender<T>(id: string, words: ByGender<T>): T {
  return wordOfSex(findPerson(id)?.sex, words);
}

export function childIds(id: string): ReadonlyArray<string> {
  return childIdsByParent().get(id) ?? [];
}

export function isFemale(id: string): boolean {
  return findPerson(id)?.sex === Sex.FEMALE;
}

export function parentIds(id: string): ReadonlyArray<string> {
  const person = findPerson(id);
  return [person?.father, person?.mother].filter((parent) => isKnownPerson(parent));
}

export function siblingsWithoutParents(id: string): ReadonlyArray<string> {
  return (findPerson(id)?.siblings ?? []).filter((sibling) => isKnownPerson(sibling));
}

export function wordOfSex<T>(sex: Sex | undefined, words: ByGender<T>): T {
  switch (sex) {
    case Sex.FEMALE:
      return words.feminine;
    case Sex.MALE:
      return words.masculine;
    case undefined:
      return words.unknownSex;
  }
}

function depthsFrom(
  id: string,
  nextIds: (current: string) => ReadonlyArray<string>,
): ReadonlyMap<string, number> {
  const depths = new Map([[id, 0]]);
  for (const [current, depth] of depths) {
    for (const next of nextIds(current)) {
      if (depths.has(next)) {
        continue;
      }
      depths.set(next, depth + 1);
    }
  }
  return depths;
}

function hasRelationship(first: string, second: string, kind: RelationshipKind): boolean {
  const isToldBy = (id: string, partnerId: string): boolean =>
    personOf(id).relationships.some((own) => own.partnerId === partnerId && own.kind === kind);
  return isToldBy(first, second) || isToldBy(second, first);
}

export type ByGender<T> = { feminine: T; masculine: T; unknownSex: T };

export type GenderWords = ByGender<string>;
