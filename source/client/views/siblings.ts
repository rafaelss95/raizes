import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { BloodKind, bloodRelation } from '#source/client/family/blood-kinship';
import { personOf } from '#source/client/family/family-store';
import { childIds, parentIds, siblingsWithoutParents } from '#source/client/family/relatives';
import { kinshipTitle } from '#source/client/texts/kinship-words';

const PARENTS_OF_HALF_SIBLINGS = 3;
const YEAR_PATTERN = /\d{4}/u;

export function halfSiblingLabel(rootId: string, id: string): string {
  const relation = bloodRelation(rootId, id);
  const parents = new Set([parentIds(rootId), parentIds(id)].flat());
  return relation?.kind === BloodKind.SIBLING && parents.size === PARENTS_OF_HALF_SIBLINGS
    ? kinshipTitle(relation.kinship)
    : '';
}

export function siblingGroup(id: string): ReadonlyArray<string> {
  const ofParents = parentIds(id).flatMap((parent) => childIds(parent));
  return sortedByAge([...new Set([ofParents, siblingsWithoutParents(id), [id]].flat())]);
}

export function sortedByAge(ids: ReadonlyArray<string>): ReadonlyArray<string> {
  return ids.toSorted((one, other) => birthYear(one) - birthYear(other));
}

function birthYear(id: string): number {
  const [year] = YEAR_PATTERN.exec(personOf(id).shortBirth) ?? [];
  return year == null ? Number.MAX_SAFE_INTEGER : numberFrom(year);
}
