import {
  isConfirmationNarrowed,
  isInConfirmation,
} from '#source/client/controls/confirmation-filter';
import {
  ancestorDepths,
  childIds,
  coupleIds,
  parentIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';
import { LimbKind } from '#source/client/tree/canopy-types';

export function leadsToConfirmation(kind: LimbKind, id: string): boolean {
  if (!isConfirmationNarrowed()) {
    return false;
  }
  switch (kind) {
    case LimbKind.CHILDREN:
      return areSomeBelow(childIds(id));
    case LimbKind.PARENTS:
      return [...ancestorDepths(id).keys()].some(
        (ancestor) =>
          (ancestor !== id && isInConfirmation(ancestor)) || areSomeBelow(siblingsOf(ancestor)),
      );
    case LimbKind.SIBLINGS:
      return areSomeBelow(siblingsOf(id));
  }
}

function areSomeBelow(ids: ReadonlyArray<string>): boolean {
  const reached = new Set(ids);
  for (const id of reached) {
    if (isInConfirmation(id)) {
      return true;
    }
    for (const relative of [childIds(id), coupleIds(id)].flat()) {
      reached.add(relative);
    }
  }
  return false;
}

function siblingsOf(id: string): ReadonlyArray<string> {
  const ofParents = parentIds(id).flatMap((parent) => childIds(parent));
  return [ofParents, siblingsWithoutParents(id)].flat().filter((sibling) => sibling !== id);
}
