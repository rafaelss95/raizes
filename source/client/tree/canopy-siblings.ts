import type { CanopyItem } from '#source/client/tree/canopy-types';
import type { LayoutScope } from '#source/client/tree/placed-once';
import { parentIds } from '#source/client/family/relatives';
import { twinIds, withTwinsTogether } from '#source/client/family/twins';
import { areParentsApart } from '#source/client/family/union-kind';
import { familyItems, personCluster } from '#source/client/tree/canopy-descendants';
import { isColliding, isPerson, moveItems, placedPerson } from '#source/client/tree/canopy-items';
import { cardSize, itemGaps, levelTop } from '#source/client/tree/canopy-measures';
import { isWithoutFamily, shownChildren, shownPartners } from '#source/client/tree/canopy-scope';
import { PersonRole } from '#source/client/tree/canopy-types';
import { coupleGap } from '#source/client/tree/couple-gap';
import { claimedPartners } from '#source/client/tree/placed-once';

const LARGEST_SIBLING_ROW = 6;
const MOST_TURNS = 400;
const ORDER_BEFORE_SIBLINGS = -2;

export enum BlockSide {
  LEFT = 'left',
  RIGHT = 'right',
}

export function addSiblings(
  scope: LayoutScope,
  block: CanopyBlock,
  { direction, id, level, parents }: SiblingPlace,
): void {
  const siblings = scope.siblingRows.get(id) ?? [];
  const twins = twinIds(id);
  const halfSiblings = siblings.filter((sibling) => isOfOtherUnion(scope, parents, sibling));
  const wholeSiblings = siblings
    .filter((sibling) => !halfSiblings.includes(sibling))
    .toSorted(
      (one, other) =>
        Number(twins.includes(other)) - Number(twins.includes(one)) ||
        shownChildren(scope, one).length - shownChildren(scope, other).length,
    );
  block[direction > 0 ? BlockSide.RIGHT : BlockSide.LEFT].push(
    ...wholeSiblingUnits(scope, {
      direction,
      id,
      level,
      siblings: withTwinsTogether(wholeSiblings),
    }),
  );
  for (const [index, halfSibling] of halfSiblings.entries()) {
    addHalfSibling(scope, block, { halfSibling, id, level, order: index / 100, parents });
  }
}

export function itemsOf({ fixed, left, right }: CanopyBlock): ReadonlyArray<CanopyItem> {
  return [fixed, itemsOfUnits(left), itemsOfUnits(right)].flat();
}

export function itemsOfUnits(units: ReadonlyArray<SideUnit>): ReadonlyArray<CanopyItem> {
  return units.flatMap((unit) => unit.items);
}

export function spreadUnits({ fixed, ...sides }: CanopyBlock, side: BlockSide): SideUnit[] {
  const isOnRight = side === BlockSide.RIGHT;
  const direction = isOnRight ? 1 : -1;
  const spots = [...fixed];
  const anchors = Map.groupBy(
    fixed.filter((item) => isPerson(item)),
    ({ id }) => id,
  );
  const units = sides[side].toSorted(
    (one, other) => one.level - other.level || one.order - other.order,
  );
  for (const unit of units) {
    const [anchor] = anchors.get(unit.anchorId) ?? [];
    const [first] = unit.items;
    if (anchor == null || first == null) {
      continue;
    }
    moveItems(unit.items, anchor.x + direction * (cardSize.width + unit.gap) - first.x);
    let turn = 0;
    while (turn < MOST_TURNS && isPushedOutward(unit, spots, direction)) {
      turn += 1;
    }
    spots.push(...unit.items);
  }
  return units;
}

function addHalfSibling(
  scope: LayoutScope,
  block: CanopyBlock,
  { halfSibling, id, level, order, parents }: HalfSiblingPlace,
): void {
  const ofPerson = parentIds(halfSibling);
  const common = parents.find((parent) => ofPerson.includes(parent));
  const other = ofPerson.find((parent) => parent !== common);
  if (common == null || other == null) {
    return;
  }
  const anchor = block.fixed.find((item) => isPerson(item) && item.id === common);
  const isOnLeft = anchor != null && anchor.x < 0;
  const units = block[isOnLeft ? BlockSide.LEFT : BlockSide.RIGHT];
  units.push({
    anchorId: id,
    gap: itemGaps.card,
    items: familyItems(scope, {
      direction: isOnLeft ? -1 : 1,
      id: halfSibling,
      level,
      role: PersonRole.COLLATERAL,
    }),
    level,
    order: ORDER_BEFORE_SIBLINGS + order,
  });
  for (const partner of claimedPartners(scope, [other])) {
    const place = { id: partner, level: level + 1, role: PersonRole.PARTNER, x: 0 };
    units.push({
      anchorId: anchor == null ? id : common,
      gap: areParentsApart(common, partner) ? itemGaps.card : coupleGap(common, partner, level + 1),
      items: [placedPerson(place, { ownerId: common })],
      level: level + 1,
      order: ORDER_BEFORE_SIBLINGS,
    });
  }
}

function isOfOtherUnion(
  scope: LayoutScope,
  parents: ReadonlyArray<string>,
  sibling: string,
): boolean {
  const ofSibling = parentIds(sibling);
  const other = ofSibling.find((parent) => !parents.includes(parent));
  const common = parents.find((parent) => ofSibling.includes(parent));
  return (
    parents.length === 2 &&
    other != null &&
    common != null &&
    shownPartners(scope, common).includes(other)
  );
}

function isPushedOutward(
  { gap, items }: SideUnit,
  spots: ReadonlyArray<CanopyItem>,
  direction: number,
): boolean {
  let hasMoved = false;
  for (const spot of spots) {
    for (const item of items) {
      if (!isColliding(spot, item, gap)) {
        continue;
      }
      const missing = (spot.width + item.width) / 2 + gap - direction * (item.x - spot.x);
      moveItems(items, direction * missing);
      hasMoved = true;
    }
  }
  return hasMoved;
}

function wholeSiblingUnits(
  scope: LayoutScope,
  { direction, id, level, siblings }: WholeSiblings,
): ReadonlyArray<SideUnit> {
  const role = PersonRole.COLLATERAL;
  const isLargeFamily = siblings.length > LARGEST_SIBLING_ROW;
  if (isLargeFamily && siblings.every((sibling) => isWithoutFamily(scope, sibling))) {
    const items = personCluster({ ids: siblings, ownerId: id, role, y: levelTop(level) });
    return [{ anchorId: id, gap: itemGaps.card, items, level, order: 0 }];
  }
  return siblings.map((sibling, order) => ({
    anchorId: id,
    gap: itemGaps.card,
    items: familyItems(scope, { direction, id: sibling, level, role }),
    level,
    order,
  }));
}

export type CanopyBlock = { fixed: CanopyItem[]; left: SideUnit[]; right: SideUnit[] };

type HalfSiblingPlace = {
  halfSibling: string;
  id: string;
  level: number;
  order: number;
  parents: ReadonlyArray<string>;
};

type SiblingPlace = {
  direction: number;
  id: string;
  level: number;
  parents: ReadonlyArray<string>;
};

export type SideUnit = {
  anchorId: string;
  gap: number;
  items: ReadonlyArray<CanopyItem>;
  level: number;
  order: number;
};

type WholeSiblings = {
  direction: number;
  id: string;
  level: number;
  siblings: ReadonlyArray<string>;
};
