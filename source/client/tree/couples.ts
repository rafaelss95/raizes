import type { Point } from '#source/client/motion/curves';
import type {
  CanopyLayout,
  PersonCluster,
  PlacedPerson,
  Union,
  Vacancy,
} from '#source/client/tree/canopy-types';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { kinLineOf } from '#source/client/family/kin-couples';
import { nameWithSurname } from '#source/client/family/names';
import { parentIds } from '#source/client/family/relatives';
import { UnionKind } from '#source/client/family/union-kind';
import { unionLevel } from '#source/client/family/union-level';
import { escapedHtml } from '#source/client/page/dom';
import { inRem } from '#source/client/page/text-scale';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import {
  avatarCenterY,
  isLinesView,
  isMiniLevel,
  signCenterY,
} from '#source/client/tree/canopy-measures';
import { PersonRole } from '#source/client/tree/canopy-types';
import { areaAttribute } from '#source/client/tree/world-area';

const SIGN_DROP_IN_PIXELS = 5;
const WIDEST_COUPLE_GAP_IN_PIXELS = 9;
const signs = {
  [UnionKind.MARRIED]: '<circle cx="8.500" cy="12" r="5"/><circle cx="15.500" cy="12" r="5"/>',
  [UnionKind.SEPARATED]: '<circle cx="6" cy="12" r="4.500"/><circle cx="18" cy="12" r="4.500"/>',
  [UnionKind.UNMARRIED]: '<path d="M4 12h16" stroke-width="3"/>',
} satisfies Record<UnionKind, string>;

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

export function unionLinesHtml(layout: CanopyLayout): string {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return layout.unions
    .flatMap((union) => {
      const couple = coupleApart(union, layout, placedById);
      if (couple == null) {
        return [];
      }
      const { first, second } = couple;
      return [
        `<path class="union-line"${levelAttribute(union.firstId, union.secondId)} ${areaAttribute([first, second])} data-link="${union.firstId}${VALUE_SEPARATOR}${union.secondId}" data-spouse="${Math.abs(first.level)}" d="M ${first.x + first.width / 2} ${signCenterY(first)} H ${second.x - second.width / 2}"/>`,
      ];
    })
    .join('');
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

export function unionMarksHtml(layout: CanopyLayout): string {
  return unionMarks(layout)
    .map(({ firstId, isBetweenCards, isMini, key, kind, level, secondId, x, y }) => {
      const kinLine = kinLineOf(firstId, secondId);
      const names = treeCopy.unionLabels[kind](nameWithSurname(firstId), nameWithSurname(secondId));
      const label = escapedHtml(`${names}${kinCoupleTexts.signNotes[kinLine]}`);
      return `<button aria-label="${label}" class="union-sign${isMini ? ' mini' : ''}${isBetweenCards ? ' between-cards' : ''}" data-kin="${kinLine}" data-kind="${kind}"${levelAttribute(firstId, secondId)} data-link="${firstId}${VALUE_SEPARATOR}${secondId}" data-spouse="${level}" data-union="${key}" ${areaAttribute([{ x, y }])} style="left:${inRem(x)};top:${inRem(y)}" title="${label}" type="button"><svg aria-hidden="true" class="union-sign-drawing" viewBox="0 6 24 12">${signs[kind]}</svg></button>`;
    })
    .join('');
}

function coupleApart(
  union: Union,
  layout: CanopyLayout,
  placedById: ReadonlyMap<string, PlacedPerson>,
): Couple | null {
  const couple = rowCouple(union, placedById);
  const isApart =
    couple != null &&
    !areSideBySide(couple.first, couple.second) &&
    !isAnyoneBetween(layout, [couple.first, couple.second]);
  return isApart ? couple : null;
}

export function areSideBySide(first: PlacedPerson, second: PlacedPerson): boolean {
  const gap = Math.abs(first.x - second.x) - (first.width + second.width) / 2;
  return first.y === second.y && gap <= WIDEST_COUPLE_GAP_IN_PIXELS;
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

function levelAttribute(firstId: string, secondId: string): string {
  const level = unionLevel(firstId, secondId);
  return level == null ? '' : ` data-level="${level}"`;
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

type UnionMark = {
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
