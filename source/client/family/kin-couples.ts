import { findPerson, isGuest } from '#source/client/family/family-store';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { provenPath } from '#source/client/family/proven-path';
import { ancestorDepths } from '#source/client/family/relatives';

const FARTHEST_DRAWN_DEGREE = 3;
const STEPS_BEFORE_DEGREE = 3;

export enum KinLine {
  CONFIRMED = 'confirmed',
  NONE = 'none',
  PROBABLE = 'probable',
}

export function commonAncestry(firstId: string, secondId: string): CommonAncestry | null {
  const isClosed =
    isGuest() && [firstId, secondId].some((id) => findPerson(id)?.isDeceased !== true);
  const ofSecond = ancestorDepths(secondId);
  const shared = [...ancestorDepths(firstId)].flatMap(([id, firstDepth]) => {
    const secondDepth = ofSecond.get(id);
    return secondDepth == null ? [] : [{ firstDepth, id, secondDepth }];
  });
  const [nearest] = shared.toSorted(
    (one, other) =>
      one.firstDepth + one.secondDepth - other.firstDepth - other.secondDepth ||
      Math.max(one.firstDepth, one.secondDepth) - Math.max(other.firstDepth, other.secondDepth),
  );
  if (isClosed || nearest == null || Math.min(nearest.firstDepth, nearest.secondDepth) === 0) {
    return null;
  }
  const { firstDepth, secondDepth } = nearest;
  return {
    ancestorIds: shared.flatMap((each) =>
      each.firstDepth === firstDepth && each.secondDepth === secondDepth ? [each.id] : [],
    ),
    degree: firstDepth + secondDepth - STEPS_BEFORE_DEGREE,
    firstDepth,
    secondDepth,
  };
}

export function isWeakAncestry(
  personIds: ReadonlyArray<string>,
  { ancestorIds }: CommonAncestry,
): boolean {
  return personIds.some((id) => ancestorIds.some((ancestorId) => isWeakPath(id, ancestorId)));
}

export function kinLineOf(firstId: string, secondId: string): KinLine {
  const ancestry = commonAncestry(firstId, secondId);
  if (ancestry == null || ancestry.degree > FARTHEST_DRAWN_DEGREE) {
    return KinLine.NONE;
  }
  return isWeakAncestry([firstId, secondId], ancestry) ? KinLine.PROBABLE : KinLine.CONFIRMED;
}

function isWeakPath(personId: string, ancestorId: string): boolean {
  const path = provenPath(personId, ancestorId) ?? [];
  return path.some(({ childId, parentId }) => isWeakLinkBetween(parentId, childId));
}

export type CommonAncestry = {
  ancestorIds: ReadonlyArray<string>;
  degree: number;
  firstDepth: number;
  secondDepth: number;
};
