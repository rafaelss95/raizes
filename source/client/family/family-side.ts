import { viewState } from '#source/client/app/view-state';
import { personOf } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import {
  ancestorDepthsWithSiblings,
  areFormerSpouses,
  partnerIds,
} from '#source/client/family/relatives';

export function familySide(id: string): FamilySide | null {
  const { rootId } = viewState;
  if (id === rootId) {
    return null;
  }
  const { father, mother } = personOf(rootId);
  const sideOf = (personId: string): FamilySide | null => {
    const isFromFather = isLinked(father, personId);
    if (isFromFather === isLinked(mother, personId)) {
      return null;
    }
    return isFromFather ? FamilySide.FATHER : FamilySide.MOTHER;
  };
  const own = sideOf(id);
  if (own != null || isLinked(father, id)) {
    return own;
  }
  return (
    partnerIds(id)
      .map((partner) => sideOf(partner))
      .find((side) => side != null) ?? null
  );
}

export function familySideColor(id: string): string {
  switch (familySide(id)) {
    case FamilySide.FATHER:
      return 'var(--father-side)';
    case FamilySide.MOTHER:
      return 'var(--mother-side)';
    case null:
      return 'var(--neutral)';
  }
}

export function hasUnionEnded(first: string, second: string): boolean {
  return (
    areFormerSpouses(first, second) ||
    personOf(first).isDeceased === true ||
    personOf(second).isDeceased === true
  );
}

function isLinked(ancestorId: string | undefined, id: string): boolean {
  if (ancestorId == null) {
    return false;
  }
  const reached = ancestorDepthsWithSiblings(ancestorId);
  return [...ancestorDepthsWithSiblings(id).keys()].some((key) => reached.has(key));
}
