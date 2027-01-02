import { BloodKind, bloodRelation } from '#source/client/family/blood-kinship';
import {
  childIds,
  parentIds,
  siblingsWithoutParents,
  idsInBirthOrder,
} from '#source/client/family/relatives';
import { kinshipTitle } from '#source/client/texts/kinship-words';

const PARENTS_OF_HALF_SIBLINGS = 3;

export function halfSiblingLabel(rootId: string, id: string): string {
  const relation = bloodRelation(rootId, id);
  const parents = new Set([parentIds(rootId), parentIds(id)].flat());
  return relation?.kind === BloodKind.SIBLING && parents.size === PARENTS_OF_HALF_SIBLINGS
    ? kinshipTitle(relation.kinship)
    : '';
}

export function siblingGroup(id: string): ReadonlyArray<string> {
  const ofParents = parentIds(id).flatMap((parent) => childIds(parent));
  return idsInBirthOrder([...new Set([ofParents, siblingsWithoutParents(id), [id]].flat())]);
}
