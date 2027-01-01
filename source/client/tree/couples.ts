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

const FRAME_MARGIN_IN_PIXELS = 5;
export const FRAME_REACH_IN_PIXELS = FRAME_MARGIN_IN_PIXELS + 0.75;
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

export function coupleFramesHtml({ placedPeople, unions }: CanopyLayout): string {
  const placedById = new Map(placedPeople.map((placed) => [placed.id, placed]));
  const couples = unions
    .flatMap((union) => {
      const couple = coupleOf(union, placedById);
      return couple == null ? [] : [couple];
    })
    .toSorted((one, other) => one.first.x - other.first.x);
  const frames: PlacedPerson[][] = [];
  for (const { first, second } of couples) {
    const known = frames.find((people) => people.includes(first));
    if (known == null) {
      frames.push([first, second]);
    } else {
      known.push(second);
    }
  }
  return frames.map((people) => frameHtml(people) ?? '').join('');
}

export function coupleOf(
  union: Union,
  placedById: ReadonlyMap<string, PlacedPerson>,
): Couple | null {
  const couple = rowCouple(union, placedById);
  return couple != null && areSideBySide(couple.first, couple.second) ? couple : null;
}

export function framedIds(
  unions: ReadonlyArray<Union>,
  placedById: ReadonlyMap<string, PlacedPerson>,
): ReadonlySet<string> {
  const ids = unions.flatMap((union) =>
    coupleOf(union, placedById) == null ? [] : [union.firstId, union.secondId],
  );
  return new Set(isLinesView() ? [] : ids);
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
        `<path class="union-line" ${areaAttribute([first, second])} data-link="${union.firstId}${VALUE_SEPARATOR}${union.secondId}" data-spouse="${Math.abs(first.level)}" d="M ${first.x + first.width / 2} ${signCenterY(first)} H ${second.x - second.width / 2}"/>`,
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
      isInFrame: !isLinesView() && areSideBySide(couple.first, couple.second),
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
    .map(({ firstId, isInFrame, isMini, key, kind, level, secondId, x, y }) => {
      const kinLine = kinLineOf(firstId, secondId);
      const names = treeCopy.unionLabels[kind](nameWithSurname(firstId), nameWithSurname(secondId));
      const label = escapedHtml(`${names}${kinCoupleTexts.signNotes[kinLine]}`);
      return `<button aria-label="${label}" class="union-sign${isMini ? ' mini' : ''}${isInFrame ? ' in-frame' : ''}" data-kin="${kinLine}" data-kind="${kind}" data-link="${firstId}${VALUE_SEPARATOR}${secondId}" data-spouse="${level}" data-union="${key}" ${areaAttribute([{ x, y }])} style="left:${inRem(x)};top:${inRem(y)}" title="${label}" type="button"><svg aria-hidden="true" class="union-sign-drawing" viewBox="0 6 24 12">${signs[kind]}</svg></button>`;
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

function frameHtml(people: ReadonlyArray<PlacedPerson>): string | null {
  const [first] = people;
  if (first == null) {
    return null;
  }
  const { height, level, y } = first;
  const left = Math.min(...people.map(({ width, x }) => x - width / 2)) - FRAME_MARGIN_IN_PIXELS;
  const right = Math.max(...people.map(({ width, x }) => x + width / 2)) + FRAME_MARGIN_IN_PIXELS;
  return `<rect class="couple-frame" ${areaAttribute(people)} data-spouse="${Math.abs(level)}" x="${left}" y="${y - FRAME_MARGIN_IN_PIXELS}" width="${right - left}" height="${height + 2 * FRAME_MARGIN_IN_PIXELS}" rx="8"/>`;
}

export function markPlaces({ first, second }: Couple, layout: CanopyLayout): ReadonlyArray<Point> {
  const x = (first.x + second.x) / 2;
  const edge = first.y + first.height + FRAME_MARGIN_IN_PIXELS;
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

type UnionMark = {
  firstId: string;
  isInFrame: boolean;
  isMini: boolean;
  key: string;
  kind: UnionKind;
  level: number;
  secondId: string;
  x: number;
  y: number;
};
