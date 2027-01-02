import type { WeakLevel } from '#source/client/family/link-level';
import type { Point } from '#source/client/motion/curves';
import type { Avatar } from '#source/client/tree/avatar-radius';
import type { CanopyLayout, PlacedPerson } from '#source/client/tree/canopy-types';
import type { UnionLook } from '#source/client/tree/couples';
import type { ScenePart } from '#source/client/tree/scene-part';
import { weakLevelBetween } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';
import { radiusOf } from '#source/client/tree/avatar-radius';
import { isFork } from '#source/client/tree/canopy-items';
import { avatarCenterY } from '#source/client/tree/canopy-measures';
import { ItemKind } from '#source/client/tree/canopy-types';
import { coupleOf, isAnyoneBetween, unionPart } from '#source/client/tree/couples';
import { limbKey, scenePart, withUniqueKeys } from '#source/client/tree/scene-part';

export enum LineKind {
  LINK = 'link',
  VACANCY = 'vacancy',
}

export function directUnionLines(layout: CanopyLayout): ReadonlyArray<ScenePart<UnionLook>> {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return layout.unions.flatMap((union) => {
    const couple = coupleOf(union, placedById);
    return couple == null ? [] : [unionPart(union, couple)];
  });
}

export function linkLines(layout: CanopyLayout): ReadonlyArray<ScenePart<LinkLineLook>> {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  const childrenOfCouples = new Set(
    [
      layout.limbs.flatMap((limb) => (isFork(limb) ? [limb.childId] : [])),
      layout.vacancies.map((vacancy) => vacancy.childId),
    ].flat(),
  );
  const toParents = [...childrenOfCouples].flatMap((id) => {
    const child = placedById.get(id);
    return child == null ? [] : parentLines(child, layout, placedById);
  });
  const toOthers = layout.limbs.flatMap((limb) => {
    const { childId, parentId, points } = limb;
    const level = placedById.get(childId)?.level ?? 0;
    const line = points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ');
    return isFork(limb)
      ? []
      : [linkPart({ childId, kind: LineKind.LINK, level, line: `M ${line}`, parentId }, points)];
  });
  return withUniqueKeys([toParents, toOthers].flat());
}

function parentLines(
  child: PlacedPerson,
  layout: CanopyLayout,
  placedById: ReadonlyMap<string, PlacedPerson>,
): ReadonlyArray<ScenePart<LinkLineLook>> {
  const { id, x } = child;
  const top = avatarCenterY(child) - radiusOf(child);
  const known = parentIds(id).flatMap((parent) => placedById.get(parent) ?? []);
  const missing = layout.vacancies.filter((vacancy) => vacancy.childId === id);
  const [first, second] = [known, missing].flat().toSorted((one, other) => one.x - other.x);
  if (first == null) {
    return [];
  } else if (second == null) {
    const line = `M ${first.x} ${first.y + first.height - 2} L ${x} ${top}`;
    return [parentLine(child, first, { line, points: [child, first] })];
  }
  const y = avatarCenterY(first);
  const middle = (first.x + second.x) / 2;
  const corner = `V ${child.y - 40} H ${x} V ${top}`;
  const end = Math.abs(middle - x) < 1 ? `V ${top}` : corner;
  const isBlocked = first.level !== second.level || isAnyoneBetween(layout, [first, second]);
  return [first, second].map((parent) => {
    const direction = parent === first ? 1 : -1;
    const line = isBlocked
      ? `M ${parent.x} ${parent.y + parent.height} ${corner}`
      : `M ${parent.x + direction * radiusOf(parent)} ${y} H ${middle} ${end}`;
    return parentLine(child, parent, { line, points: [child, first, second] });
  });
}

function parentLine(
  { id, level }: PlacedPerson,
  parent: Avatar,
  { line, points }: LinePath,
): ScenePart<LinkLineLook> {
  const isVacancy = parent.kind === ItemKind.VACANCY;
  return linkPart(
    isVacancy
      ? { childId: id, kind: LineKind.VACANCY, level: Math.abs(level) + 1, line, parentId: '' }
      : { childId: id, kind: LineKind.LINK, level, line, parentId: parent.id },
    points,
  );
}

function linkPart(line: LinkedLine, points: ReadonlyArray<Point>): ScenePart<LinkLineLook> {
  return scenePart(limbKey(line), points, { ...line, weakLevel: weakLevelOf(line) });
}

function weakLevelOf({ childId, kind, parentId }: LinkedLine): WeakLevel | null {
  switch (kind) {
    case LineKind.LINK:
      return weakLevelBetween(parentId, childId);
    case LineKind.VACANCY:
      return null;
  }
}

type LinePath = { line: string; points: ReadonlyArray<Point> };

export type LinkLineLook = LinkStrength & LinkedLine;

type LinkStrength = { weakLevel: WeakLevel | null };

type LinkedLine = {
  childId: string;
  kind: LineKind;
  level: number;
  line: string;
  parentId: string;
};
