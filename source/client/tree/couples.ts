import type { Point } from '#source/client/motion/curves';
import type { CanopyLayout, PlacedPerson, Union } from '#source/client/tree/canopy-types';
import { parentIds } from '#source/client/family/relatives';
import { inRem } from '#source/client/page/text-scale';
import { isFork } from '#source/client/tree/canopy-items';
import { avatarCenterY, isLinesView, isMiniLevel } from '#source/client/tree/canopy-measures';
import { PersonRole } from '#source/client/tree/canopy-types';

const FORK_HEIGHT_IN_PIXELS = 50;
const FRAME_MARGIN_IN_PIXELS = 5;
const WIDEST_COUPLE_GAP_IN_PIXELS = 9;
const RINGS =
  '<svg class="union-rings-drawing" viewBox="0 0 24 24"><circle cx="8.500" cy="12" r="5"/><circle cx="15.500" cy="12" r="5"/></svg>';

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
  { firstId, secondId }: Union,
  placedById: ReadonlyMap<string, PlacedPerson>,
): Couple | null {
  const first = placedById.get(firstId);
  const second = placedById.get(secondId);
  if (first == null || second == null || !areSideBySide(first, second)) {
    return null;
  }
  return first.x <= second.x ? { first, second } : { first: second, second: first };
}

export function unionMarks(layout: CanopyLayout): ReadonlyArray<UnionMark> {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return layout.unions.flatMap((union) => {
    const couple = coupleOf(union, placedById);
    const place = couple == null ? placeAboveChild(union, layout, placedById) : placeOf(couple);
    const level = placedById.get(union.firstId)?.level ?? 0;
    return place == null
      ? []
      : [
          {
            ...place,
            isMini: isMiniLevel(level),
            key: [union.firstId, union.secondId].join('+'),
            level: Math.abs(level),
          },
        ];
  });
}

export function unionMarksHtml(layout: CanopyLayout): string {
  return unionMarks(layout)
    .map(
      ({ isMini, key, level, x, y }) =>
        `<span aria-hidden="true" class="union-rings${isMini ? ' mini' : ''}" data-spouse="${level}" data-union="${key}" style="left:${inRem(x)};top:${inRem(y)}">${RINGS}</span>`,
    )
    .join('');
}

function areSideBySide(first: PlacedPerson, second: PlacedPerson): boolean {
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
  return `<rect class="couple-frame" data-spouse="${Math.abs(level)}" x="${left}" y="${y - FRAME_MARGIN_IN_PIXELS}" width="${right - left}" height="${height + 2 * FRAME_MARGIN_IN_PIXELS}" rx="8"/>`;
}

function placeAboveChild(
  { firstId, secondId }: Union,
  { limbs }: CanopyLayout,
  placedById: ReadonlyMap<string, PlacedPerson>,
): Point | null {
  const childOf = (parent: string): ReadonlyArray<string> =>
    limbs.flatMap((limb) => (isFork(limb) && limb.parentId === parent ? [limb.childId] : []));
  const ofSecond = childOf(secondId);
  const child = placedById.get(childOf(firstId).findLast((id) => ofSecond.includes(id)) ?? '');
  return child == null ? null : { x: child.x, y: child.y - FORK_HEIGHT_IN_PIXELS };
}

function placeOf({ first, second }: Couple): Point {
  const y = isLinesView() ? avatarCenterY(first) : first.y + first.height + FRAME_MARGIN_IN_PIXELS;
  return { x: (first.x + second.x) / 2, y };
}

type Couple = { first: PlacedPerson; second: PlacedPerson };

type UnionMark = { isMini: boolean; key: string; level: number; x: number; y: number };
