import type { FamilySide } from '#source/client/family/family-types';
import { personOf } from '#source/client/family/family-store';
import { FamilySide as Side } from '#source/client/family/family-types';
import { ancestorDepths, parentIds } from '#source/client/family/relatives';

export function ancestorCouples(rootId: string): AncestorCouples {
  const outward = new Map<string, OutwardMember>();
  const repeats = repeatedCouples(rootId);
  for (const { again, first } of repeats) {
    turnToward(rootId, [first, again], outward);
  }
  return {
    isFixed: (childId) => outward.has(childId),
    ordered: (childId) => orderedParents(childId, outward.get(childId)),
    repeats,
  };
}

export function ancestorSides(rootId: string): ReadonlyMap<string, FamilySide> {
  const sides = new Map<string, FamilySide>();
  const { father, mother } = personOf(rootId);
  for (const [parent, side] of [
    [father, Side.FATHER],
    [mother, Side.MOTHER],
  ] as const) {
    for (const id of parent == null ? [] : ancestorDepths(parent).keys()) {
      sides.set(id, sides.get(id) ?? side);
    }
  }
  return sides;
}

export function coupleKey(childId: string): string {
  return parentIds(childId).join(' ');
}

function lineTo(rootId: string, id: string): ReadonlyArray<string> {
  if (rootId === id) {
    return [id];
  }
  for (const parent of parentIds(rootId)) {
    if (ancestorDepths(parent).has(id)) {
      return [rootId, ...lineTo(parent, id)];
    }
  }
  return [];
}

function orderedParents(childId: string, member?: OutwardMember): ReadonlyArray<string> {
  const parents = parentIds(childId);
  if (member == null) {
    return parents;
  }
  const others = parents.filter((id) => id !== member.id);
  return member.isLast ? [...others, member.id] : [member.id, ...others];
}

function repeatedCouples(rootId: string): ReadonlyArray<RepeatedCouple> {
  const firsts = new Map<string, string>();
  const repeats: RepeatedCouple[] = [];
  for (const id of ancestorDepths(rootId).keys()) {
    const key = coupleKey(id);
    const first = firsts.get(key);
    if (first != null && key.length > 0) {
      repeats.push({ again: id, first });
    } else {
      firsts.set(key, id);
    }
  }
  return repeats;
}

function turnToward(
  rootId: string,
  [first, again]: readonly [string, string],
  outward: Map<string, OutwardMember>,
): void {
  const lines = [lineTo(rootId, first), lineTo(rootId, again)] as const;
  const [firstIds, secondIds] = lines;
  const fork = firstIds.findIndex((id, index) => id !== secondIds[index]);
  const forkId = firstIds[fork - 1];
  const forkMember = firstIds[fork];
  if (forkId == null || forkMember == null) {
    return;
  }
  const isFirstLeft = orderedParents(forkId, outward.get(forkId)).indexOf(forkMember) === 0;
  for (const [index, lineIds] of lines.entries()) {
    const isLast = (index === 0) === isFirstLeft;
    for (const [step, id] of lineIds.slice(fork, -1).entries()) {
      const member = lineIds[fork + step + 1];
      if (member != null && !outward.has(id)) {
        outward.set(id, { id: member, isLast });
      }
    }
  }
}

export type AncestorCouples = {
  isFixed: (childId: string) => boolean;
  ordered: (childId: string) => ReadonlyArray<string>;
  repeats: ReadonlyArray<RepeatedCouple>;
};

type OutwardMember = { id: string; isLast: boolean };

type RepeatedCouple = { again: string; first: string };
