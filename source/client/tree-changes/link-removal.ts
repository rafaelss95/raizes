import type { Family, Person } from '#source/client/family/family-types';
import type { LinkEnds } from '#source/client/tree-changes/change-types';
import { ancestorsIn, leavingIds } from '#source/client/family/family-reach';
import {
  familyWithout,
  withoutParents,
  withoutSiblings,
} from '#source/client/family/family-without';
import { levelOf, LinkLevel } from '#source/client/family/link-level';

export enum RelativeKind {
  FATHER = 'father',
  MOTHER = 'mother',
  SIBLING = 'sibling',
}

export function removableRelatives(
  { people }: Family,
  personId: string,
): ReadonlyArray<RemovableRelative> {
  const person = people.find(({ id }) => id === personId);
  if (person == null) {
    return [];
  }
  const { familyParent, father, mother, parentageProof, proof } = person;
  const hasProbableParents = levelOf(parentageProof ?? proof) === LinkLevel.PROBABLE;
  return people.flatMap((relative): ReadonlyArray<RemovableRelative> => {
    const { id } = relative;
    if ([father, mother].includes(id)) {
      const kind = id === father ? RelativeKind.FATHER : RelativeKind.MOTHER;
      return hasProbableParents && id !== familyParent ? [{ id, kind }] : [];
    }
    const isSibling = isProbableSibling(person, id) || isProbableSibling(relative, personId);
    return isSibling ? [{ id, kind: RelativeKind.SIBLING }] : [];
  });
}

export function removalOutcome(family: Family, removal: LinkEnds): RemovalOutcome {
  const after = withLinkRemoval(family, removal);
  const keptIds = new Set(after.people.map(({ id }) => id));
  return {
    documentCount: family.documents.length - after.documents.length,
    leaving: family.people.filter(({ id }) => !keptIds.has(id)),
    staying: after.people.filter(({ id }) => removal.relativeIds.includes(id)),
  };
}

export function withLinkRemoval(family: Family, { personId, relativeIds }: LinkEnds): Family {
  const removed = new Set(
    removableRelatives(family, personId).flatMap(({ id }) =>
      relativeIds.includes(id) ? [id] : [],
    ),
  );
  if (removed.size === 0) {
    return family;
  }
  const own = new Set([personId]);
  const people = family.people.map((person) => {
    if (person.id === personId) {
      return withoutSiblings(withoutParents(person, removed), removed);
    }
    return removed.has(person.id)
      ? withoutSiblings(
          { ...person, children: person.children.filter((id) => id !== personId) },
          own,
        )
      : person;
  });
  const unlinked = { ...family, people };
  const left = familyWithout(unlinked, leavingIds(family, unlinked));
  const oldAncestors = ancestorsIn(family);
  const ancestors = ancestorsIn(left);
  return {
    ...left,
    people: left.people.map((person) =>
      oldAncestors.has(person.id) && !ancestors.has(person.id) ? atSide(person) : person,
    ),
  };
}

function atSide(person: Person): Person {
  return { ...person, isCollateral: true };
}

function isProbableSibling({ siblingProof, siblings = [] }: Person, otherId: string): boolean {
  return (
    siblingProof != null &&
    levelOf(siblingProof) === LinkLevel.PROBABLE &&
    siblings.includes(otherId)
  );
}

export type RemovableRelative = { id: string; kind: RelativeKind };

type RemovalOutcome = {
  documentCount: number;
  leaving: ReadonlyArray<Person>;
  staying: ReadonlyArray<Person>;
};
