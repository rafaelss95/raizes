import type { Point } from '#source/client/motion/curves';
import type { Avatar } from '#source/client/tree/avatar-radius';
import type { CanopyLayout, PlacedPerson, Union } from '#source/client/tree/canopy-types';
import type { LineInks } from '#source/client/tree/tree-ink';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { weakLevelBetween } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';
import { radiusOf } from '#source/client/tree/avatar-radius';
import { isFork } from '#source/client/tree/canopy-items';
import { avatarCenterY } from '#source/client/tree/canopy-measures';
import { ItemKind } from '#source/client/tree/canopy-types';
import { coupleOf, isAnyoneBetween } from '#source/client/tree/couples';
import { kinLinesHtml } from '#source/client/tree/kin-lines';
import { lineDashes } from '#source/client/tree/level-dashes';
import { lineInks } from '#source/client/tree/tree-ink';
import { areaAttribute } from '#source/client/tree/world-area';

export function linesDrawingHtml(layout: CanopyLayout): string {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  const boxes = layout.boxes.map(
    ({ height, width, x, y }) =>
      `<rect x="${x - width / 2}" y="${y}" width="${width}" height="${height}" rx="16" fill="var(--surface)" stroke="${lineInks.faint}"/>`,
  );
  const childrenOfCouples = new Set(
    [
      layout.limbs.flatMap((limb) => (isFork(limb) ? [limb.childId] : [])),
      layout.vacancies.map((vacancy) => vacancy.childId),
    ].flat(),
  );
  const toParents = [...childrenOfCouples].flatMap((id) => {
    const child = placedById.get(id);
    return child == null ? [] : [parentLinesHtml(child, layout, placedById, lineInks)];
  });
  const toOthers = layout.limbs.flatMap((limb) => {
    const { childId, parentId, points } = limb;
    const level = placedById.get(childId)?.level ?? 0;
    const line = points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ');
    return isFork(limb)
      ? []
      : [strokeHtml({ childId, level, line: `M ${line}`, parentId, points }, lineInks)];
  });
  const unions = layout.unions.map((union) => unionHtml(union, placedById, lineInks));
  return [boxes, toParents, toOthers, unions, kinLinesHtml(layout)].flat().join('');
}

function parentLinesHtml(
  child: PlacedPerson,
  layout: CanopyLayout,
  placedById: ReadonlyMap<string, PlacedPerson>,
  inks: LineInks,
): string | null {
  const { id, x } = child;
  const top = avatarCenterY(child) - radiusOf(child);
  const known = parentIds(id).flatMap((parent) => placedById.get(parent) ?? []);
  const missing = layout.vacancies.filter((vacancy) => vacancy.childId === id);
  const [first, second] = [known, missing].flat().toSorted((one, other) => one.x - other.x);
  if (first == null) {
    return null;
  } else if (second == null) {
    return parentLineHtml(
      child,
      first,
      { line: `M ${first.x} ${first.y + first.height - 2} L ${x} ${top}`, points: [child, first] },
      inks,
    );
  }
  const y = avatarCenterY(first);
  const middle = (first.x + second.x) / 2;
  const corner = `V ${child.y - 40} H ${x} V ${top}`;
  const end = Math.abs(middle - x) < 1 ? `V ${top}` : corner;
  const isBlocked = first.level !== second.level || isAnyoneBetween(layout, [first, second]);
  return [first, second]
    .map((parent) => {
      const direction = parent === first ? 1 : -1;
      const line = isBlocked
        ? `M ${parent.x} ${parent.y + parent.height} ${corner}`
        : `M ${parent.x + direction * radiusOf(parent)} ${y} H ${middle} ${end}`;
      return parentLineHtml(child, parent, { line, points: [child, first, second] }, inks);
    })
    .join('');
}

function parentLineHtml(
  { id, level }: PlacedPerson,
  parent: Avatar,
  path: LinePath,
  inks: LineInks,
): string {
  const isVacancy = parent.kind === ItemKind.VACANCY;
  return isVacancy
    ? `<path ${areaAttribute(path.points)} data-spouse="${Math.abs(level) + 1}" d="${path.line}" fill="none" stroke="${inks.faint}" stroke-width="1.6" stroke-dasharray="3 5"/>`
    : strokeHtml({ ...path, childId: id, level, parentId: parent.id }, inks);
}

function strokeHtml(
  { childId, level, line, parentId, points }: Stroke,
  { line: color }: LineInks,
): string {
  const weakLevel = weakLevelBetween(parentId, childId);
  const dashes = weakLevel == null ? '' : ` stroke-dasharray="${lineDashes[weakLevel]}"`;
  return `<path data-stroke ${areaAttribute(points)} data-tree-level="${level}" d="${line}" data-parent="${parentId}" data-child="${childId}" data-color="${color}" data-collateral="0" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${dashes}/>`;
}

function unionHtml(
  union: Union,
  placedById: ReadonlyMap<string, PlacedPerson>,
  { line: color }: LineInks,
): string | null {
  const couple = coupleOf(union, placedById);
  if (couple == null) {
    return null;
  }
  const { first, second } = couple;
  return `<path ${areaAttribute([first, second])} data-link="${union.firstId}${VALUE_SEPARATOR}${union.secondId}" data-spouse="${Math.abs(first.level)}" d="M ${first.x + radiusOf(first)} ${avatarCenterY(first)} H ${second.x - radiusOf(second)}" stroke="${color}" stroke-width="2"/>`;
}

type LinePath = { line: string; points: ReadonlyArray<Point> };

type Stroke = {
  childId: string;
  level: number;
  line: string;
  parentId: string;
  points: ReadonlyArray<Point>;
};
