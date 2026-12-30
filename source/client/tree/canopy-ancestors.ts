import type { CanopyBlock } from '#source/client/tree/canopy-siblings';
import type { CanopyItem, Ground, Vacancy } from '#source/client/tree/canopy-types';
import type { LayoutScope } from '#source/client/tree/placed-once';
import { personOf } from '#source/client/family/family-store';
import { hasEmptyPlaces, openParents } from '#source/client/tree/ancestor-hosts';
import { generationBelow } from '#source/client/tree/canopy-descendants';
import {
  clearanceBetween,
  isRootRole,
  moveItems,
  placedPerson,
} from '#source/client/tree/canopy-items';
import {
  cardSize,
  groundHeight,
  isMiniLevel,
  itemGaps,
  levelGap,
  levelTop,
  miniCardSize,
} from '#source/client/tree/canopy-measures';
import {
  isLimbOpen,
  shownChildren,
  shownParents,
  shownPartners,
  sideRelativeCount,
} from '#source/client/tree/canopy-scope';
import {
  addSiblings,
  BlockSide,
  itemsOf,
  itemsOfUnits,
  spreadUnits,
} from '#source/client/tree/canopy-siblings';
import { ItemKind, LimbKind, PersonRole } from '#source/client/tree/canopy-types';

export function relativesBlock(scope: LayoutScope, climb: Climb): CanopyBlock {
  const { direction, id, level, role } = climb;
  const around = level === 0 ? itemsAroundRoot(scope, id) : [];
  const places = parentPlaces(scope, id, level);
  const below = [placedPerson({ id, level, role, x: 0 }), ...around];
  const block = parentsBlock(scope, { ...climb, below }, places);
  block.fixed.push(...below);
  const parents = openParents(scope, id, level);
  addSiblings(scope, block, { direction, id, level, parents });
  return {
    fixed: block.fixed,
    left: spreadUnits(block, BlockSide.LEFT),
    right: spreadUnits(block, BlockSide.RIGHT),
  };
}

function coupleBlock(
  scope: LayoutScope,
  { below, ...climb }: ClimbOverItems,
  [firstPlace, secondPlace]: readonly [ParentPlace, ParentPlace],
): CanopyBlock {
  const first = placeBlock(scope, { ...climb, direction: -1 }, firstPlace);
  const second = placeBlock(scope, { ...climb, direction: 1 }, secondPlace);
  const isMini = isMiniLevel(climb.level + 1);
  const coupleGap = isMini ? 2 : itemGaps.couple;
  const firstItem = first.fixed.find((item) => isItemOfPlace(item, firstPlace));
  const secondItem = second.fixed.find((item) => isItemOfPlace(item, secondPlace));
  const closest = ((firstItem?.width ?? 0) + (secondItem?.width ?? 0)) / 2 + coupleGap;
  const between = clearanceBetween(itemsOf(first), itemsOf(second), closest, (left, right) => {
    if (left === firstItem && right === secondItem) {
      return coupleGap;
    }
    return isMiniItem(left) && isMiniItem(right) ? 0 : itemGaps.card;
  });
  const innerLeft = [first.fixed, itemsOfUnits(first.right)].flat();
  const innerRight = [itemsOfUnits(second.left), second.fixed].flat();
  const beside = Math.max(
    clearanceBetween(innerLeft, below, 0, () => itemGaps.card),
    clearanceBetween(below, innerRight, 0, () => itemGaps.card),
  );
  const distance = Math.max(between, beside * 2);
  moveItems(itemsOf(second), distance);
  moveItems([itemsOf(first), itemsOf(second)].flat(), -distance / 2);
  return {
    fixed: [first.fixed, itemsOfUnits(first.right), itemsOfUnits(second.left), second.fixed].flat(),
    left: first.left,
    right: second.right,
  };
}

function isItemOfPlace(item: CanopyItem, { childId, id, isFather }: ParentPlace): boolean {
  switch (item.kind) {
    case ItemKind.CLUSTER:
    case ItemKind.GROUND:
      return false;
    case ItemKind.PERSON:
      return item.id === id;
    case ItemKind.VACANCY:
      return id == null && item.childId === childId && item.isFather === isFather;
  }
}

function isMiniItem(item: CanopyItem): boolean {
  return 'level' in item && isMiniLevel(item.level);
}

function itemsAroundRoot(scope: LayoutScope, id: string): ReadonlyArray<CanopyItem> {
  const beside = shownPartners(scope, id).filter((partner) => !scope.hosts.has(partner));
  const partners = beside.map((partner, index) => {
    const place = Math.floor(index / 2) + 1;
    const x = (index % 2 === 0 ? 1 : -1) * place * (cardSize.width + itemGaps.couple);
    return placedPerson({ id: partner, level: 0, role: PersonRole.PARTNER, x }, { ownerId: id });
  });
  const ground: Ground = {
    height: groundHeight() + 30,
    kind: ItemKind.GROUND,
    width: 200,
    x: 0,
    y: cardSize.height,
  };
  const isOpen = shownChildren(scope, id).length > 0 && isLimbOpen(scope, LimbKind.CHILDREN, id, 0);
  const drop = groundHeight() + 46 - levelGap();
  const role = PersonRole.DESCENDANT;
  return [
    partners,
    ground,
    isOpen ? generationBelow(scope, { drop, id, level: 0, role }) : [],
  ].flat();
}

function parentPlaces(scope: LayoutScope, id: string, level: number): ReadonlyArray<ParentPlace> {
  const { father, mother } = personOf(id);
  const isHere = (parent: string | null): boolean =>
    parent == null || scope.hosts.get(parent)?.childId === id;
  if (hasEmptyPlaces(scope, level)) {
    return [
      { childId: id, id: father ?? null, isFather: true },
      { childId: id, id: mother ?? null, isFather: false },
    ].filter((place) => isHere(place.id));
  }
  const parents = isLimbOpen(scope, LimbKind.PARENTS, id, level) ? shownParents(scope, id) : [];
  return parents.flatMap((parent) =>
    isHere(parent) ? [{ childId: id, id: parent, isFather: parent === father }] : [],
  );
}

function parentsBlock(
  scope: LayoutScope,
  climb: ClimbOverItems,
  [first, second]: ReadonlyArray<ParentPlace>,
): CanopyBlock {
  if (first == null) {
    return { fixed: [], left: [], right: [] };
  }
  if (second == null) {
    const direction = isRootRole(climb.role) ? 1 : climb.direction;
    return placeBlock(scope, { ...climb, direction }, first);
  }
  return coupleBlock(
    scope,
    climb,
    shouldSwap(scope, climb, [first, second]) ? [second, first] : [first, second],
  );
}

function placeBlock(
  scope: LayoutScope,
  { direction, level, role }: Climb,
  { childId, id, isFather }: ParentPlace,
): CanopyBlock {
  const parentLevel = level + 1;
  const parentRole = isFather ? PersonRole.FATHER : PersonRole.MOTHER;
  if (id != null) {
    return relativesBlock(scope, {
      direction,
      id,
      level: parentLevel,
      role: isRootRole(role) ? parentRole : role,
    });
  }
  const isMini = isMiniLevel(parentLevel);
  const vacancy: Vacancy = {
    childId,
    height: isMini ? miniCardSize.height : cardSize.height,
    isFather,
    kind: ItemKind.VACANCY,
    level: parentLevel,
    width: isMini ? miniCardSize.width : cardSize.width,
    x: 0,
    y: levelTop(parentLevel),
  };
  return { fixed: [vacancy], left: [], right: [] };
}

function shouldSwap(
  scope: LayoutScope,
  { direction, role }: Climb,
  [first, second]: readonly [ParentPlace, ParentPlace],
): boolean {
  if (isRootRole(role) || first.id == null || second.id == null) {
    return false;
  }
  const difference = sideRelativeCount(scope, first.id) - sideRelativeCount(scope, second.id);
  return direction > 0 ? difference > 0 : difference < 0;
}

type Climb = { direction: number; id: string; level: number; role: PersonRole };

type ClimbOverItems = Climb & ItemsBelow;

type ItemsBelow = { below: ReadonlyArray<CanopyItem> };

type ParentPlace = { childId: string; id: string | null; isFather: boolean };
