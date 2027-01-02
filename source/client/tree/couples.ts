import type { LinkLevel } from '#source/client/family/link-level';
import type { UnionKind } from '#source/client/family/union-kind';
import type { Point } from '#source/client/motion/curves';
import type {
  CanopyLayout,
  PersonCluster,
  PlacedPerson,
  Union,
  Vacancy,
} from '#source/client/tree/canopy-types';
import type { ScenePart } from '#source/client/tree/scene-part';
import { parentIds } from '#source/client/family/relatives';
import { unionLevel } from '#source/client/family/union-level';
import {
  avatarCenterY,
  isLinesView,
  isMiniLevel,
  signCenterY,
} from '#source/client/tree/canopy-measures';
import { PersonRole } from '#source/client/tree/canopy-types';
import { areSideBySide } from '#source/client/tree/couple-gap';
import { scenePart } from '#source/client/tree/scene-part';

const SIGN_DROP_IN_PIXELS = 5;

export function childrenStartX(
  placed: PlacedPerson,
  childId: string,
  placedById: ReadonlyMap<string, PlacedPerson>,
): number {
  const partner = parentIds(childId)
    .flatMap((parent) => placedById.get(parent) ?? [])
    .find((parent) => parent.id !== placed.id && areSideBySide(placed, parent));
  const isAtTrunk = placed.role === PersonRole.ROOT;
  return partner == null || isAtTrunk ? placed.x : (placed.x + partner.x) / 2;
}

export function coupleOf(
  union: Union,
  placedById: ReadonlyMap<string, PlacedPerson>,
): Couple | null {
  const couple = rowCouple(union, placedById);
  return couple != null && areSideBySide(couple.first, couple.second) ? couple : null;
}

export function isAnyoneBetween(
  { boxes, placedPeople }: RowItems,
  [first, second]: readonly [Neighbor, Neighbor],
): boolean {
  const y = avatarCenterY(first);
  return [placedPeople, boxes].flat().some((item) => {
    const isInBand = item.y < y + 60 && item.y + item.height > y;
    const isInside = item.x > first.x && item.x < second.x;
    return item !== first && item !== second && isInBand && isInside;
  });
}

export function unionLines(layout: CanopyLayout): ReadonlyArray<ScenePart<UnionLook>> {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return layout.unions.flatMap((union) => {
    const couple = linkedCouple(union, layout, placedById);
    return couple == null ? [] : [unionPart(union, couple)];
  });
}

export function unionMarks(layout: CanopyLayout): ReadonlyArray<UnionMark> {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return layout.unions.flatMap((union) => {
    const couple = rowCouple(union, placedById);
    if (couple == null) {
      return [];
    }
    const { firstId, kind, secondId } = union;
    const { level } = couple.first;
    return markPlaces(couple, layout).map(({ x, y }, index) => ({
      firstId,
      isBetweenCards: !isLinesView() && areSideBySide(couple.first, couple.second),
      isMini: isMiniLevel(level),
      key: [firstId, secondId, index].join('+'),
      kind,
      level: Math.abs(level),
      secondId,
      x,
      y,
    }));
  });
}

export function unionPart(union: Union, couple: Couple): ScenePart<UnionLook> {
  const key = `union ${union.firstId} ${union.secondId}`;
  const level = unionLevel(union.firstId, union.secondId);
  return scenePart(key, [couple.first, couple.second], { couple, level, union });
}

function linkedCouple(
  union: Union,
  layout: CanopyLayout,
  placedById: ReadonlyMap<string, PlacedPerson>,
): Couple | null {
  const couple = rowCouple(union, placedById);
  const isLinked = couple != null && !isAnyoneBetween(layout, [couple.first, couple.second]);
  return isLinked ? couple : null;
}

export function markPlaces({ first, second }: Couple, layout: CanopyLayout): ReadonlyArray<Point> {
  const x = (first.x + second.x) / 2;
  const edge = first.y + first.height + SIGN_DROP_IN_PIXELS;
  return !areSideBySide(first, second) && isAnyoneBetween(layout, [first, second])
    ? [
        { x: first.x, y: edge },
        { x: second.x, y: edge },
      ]
    : [{ x, y: signCenterY(first) }];
}

export function rowCouple(
  { firstId, secondId }: Union,
  placedById: ReadonlyMap<string, PlacedPerson>,
): Couple | null {
  const first = placedById.get(firstId);
  const second = placedById.get(secondId);
  if (first == null || second == null || first.y !== second.y) {
    return null;
  }
  return first.x <= second.x ? { first, second } : { first: second, second: first };
}

export type Couple = { first: PlacedPerson; second: PlacedPerson };

type Neighbor = PlacedPerson | Vacancy;

export type RowItems = {
  boxes: ReadonlyArray<PersonCluster>;
  placedPeople: ReadonlyArray<PlacedPerson>;
};

export type UnionLook = { couple: Couple; level: LinkLevel | null; union: Union };

export type UnionMark = {
  firstId: string;
  isBetweenCards: boolean;
  isMini: boolean;
  key: string;
  kind: UnionKind;
  level: number;
  secondId: string;
  x: number;
  y: number;
};
