import { family, findPerson, isKnownPerson, personOf } from '#source/client/family/family-store';
import { Sex } from '#source/client/family/family-types';

const UNKNOWN_PARENTS_PREFIX = 'parents of ';

export function ancestorDepths(id: string): ReadonlyMap<string, number> {
  return depthsFrom(id, parentIds);
}

export function ancestorDepthsWithSiblings(id: string): ReadonlyMap<string, number> {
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
}

export function areFormerSpouses(first: string, second: string): boolean {
  return (
    (personOf(first).formerSpouses ?? []).includes(second) ||
    (personOf(second).formerSpouses ?? []).includes(first)
  );
}

export function byGender(id: string, words: GenderWords): string {
  switch (findPerson(id)?.sex) {
    case Sex.FEMALE:
      return words.feminine;
    case Sex.MALE:
      return words.masculine;
    case undefined:
      return words.neutral;
  }
}

export function childIds(id: string): ReadonlyArray<string> {
  const { people } = family();
  return people.flatMap((person) =>
    person.father === id || person.mother === id ? [person.id] : [],
  );
}

export function descendantDepths(id: string): ReadonlyMap<string, number> {
  return depthsFrom(id, childIds);
}

export function isFemale(id: string): boolean {
  return findPerson(id)?.sex === Sex.FEMALE;
}

export function parentIds(id: string): ReadonlyArray<string> {
  const person = findPerson(id);
  return [person?.father, person?.mother].filter((parent) => isKnownPerson(parent));
}

export function partnerIds(id: string): ReadonlyArray<string> {
  const person = findPerson(id);
  if (person == null) {
    return [];
  }
  const own = [...person.spouses, person.partner].filter((partner) => isKnownPerson(partner));
  const { people } = family();
  const others = people.flatMap((other) =>
    other.spouses.includes(id) || other.partner === id ? [other.id] : [],
  );
  return [...new Set([own, others].flat())];
}

export function siblingsWithoutParents(id: string): ReadonlyArray<string> {
  return (findPerson(id)?.siblings ?? []).filter((sibling) => isKnownPerson(sibling));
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

export type GenderWords = { feminine: string; masculine: string; neutral: string };
