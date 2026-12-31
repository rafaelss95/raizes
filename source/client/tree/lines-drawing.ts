import type {
  CanopyLayout,
  Limb,
  PlacedPerson,
  Union,
  Vacancy,
} from '#source/client/tree/canopy-types';
import type { LineInks } from '#source/client/tree/tree-ink';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';
import { unionEnds } from '#source/client/tree/canopy-drawing';
import { cardSize, isMiniLevel } from '#source/client/tree/canopy-measures';
import { ItemKind, LimbPart, PersonRole } from '#source/client/tree/canopy-types';
import { lineInks } from '#source/client/tree/tree-ink';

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
      : [strokeHtml({ childId, level, line: `M ${line}`, parentId }, lineInks)];
  });
  const unions = layout.unions.map((union) => unionHtml(union, placedById, lineInks));
  return [boxes, toParents, toOthers, unions].flat().join('');
}

function centerY({ level, y }: Avatar): number {
  return y + (isMiniLevel(level) ? 20 : 32);
}

function isBetween(
  { boxes, placedPeople }: CanopyLayout,
  [first, second]: readonly [Avatar, Avatar],
): boolean {
  const y = centerY(first);
  return [placedPeople, boxes].flat().some((item) => {
    const isInBand = item.y < y + 60 && item.y + item.height > y;
    const isInside = item.x > first.x && item.x < second.x;
    return item !== first && item !== second && isInBand && isInside;
  });
}

function isFork({ part }: Limb): boolean {
  return part === LimbPart.FORK;
}

function parentLinesHtml(
  child: PlacedPerson,
  layout: CanopyLayout,
  placedById: ReadonlyMap<string, PlacedPerson>,
  inks: LineInks,
): string | null {
  const { id, x } = child;
  const top = centerY(child) - radiusOf(child);
  const known = parentIds(id).flatMap((parent) => placedById.get(parent) ?? []);
  const missing = layout.vacancies.filter((vacancy) => vacancy.childId === id);
  const [first, second] = [known, missing].flat().toSorted((one, other) => one.x - other.x);
  if (first == null) {
    return null;
  } else if (second == null) {
    return parentLineHtml(
      child,
      first,
      `M ${first.x} ${first.y + first.height - 2} L ${x} ${top}`,
      inks,
    );
  }
  const y = centerY(first);
  const middle = (first.x + second.x) / 2;
  const corner = `V ${child.y - 40} H ${x} V ${top}`;
  const end = Math.abs(middle - x) < 1 ? `V ${top}` : corner;
  const isBlocked = first.level !== second.level || isBetween(layout, [first, second]);
  return [first, second]
    .map((parent) => {
      const direction = parent === first ? 1 : -1;
      const line = isBlocked
        ? `M ${parent.x} ${parent.y + parent.height} ${corner}`
        : `M ${parent.x + direction * radiusOf(parent)} ${y} H ${middle} ${end}`;
      return parentLineHtml(child, parent, line, inks);
    })
    .join('');
}

function parentLineHtml(
  { id, level }: PlacedPerson,
  parent: Avatar,
  line: string,
  inks: LineInks,
): string {
  const isVacancy = parent.kind === ItemKind.VACANCY;
  return isVacancy
    ? `<path data-spouse="${Math.abs(level) + 1}" d="${line}" fill="none" stroke="${inks.faint}" stroke-width="1.6" stroke-dasharray="3 5"/>`
    : strokeHtml({ childId: id, level, line, parentId: parent.id }, inks);
}

function radiusOf(avatar: Avatar): number {
  if (isMiniLevel(avatar.level)) {
    return 19;
  }
  const isRoot = avatar.kind === ItemKind.PERSON && avatar.role === PersonRole.ROOT;
  return isRoot ? 31 : 28;
}

function strokeHtml({ childId, level, line, parentId }: Stroke, { line: color }: LineInks): string {
  const dashes = isWeakLinkBetween(parentId, childId) ? ' stroke-dasharray="9 7"' : '';
  return `<path data-stroke data-tree-level="${level}" d="${line}" data-parent="${parentId}" data-child="${childId}" data-color="${color}" data-collateral="0" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${dashes}/>`;
}

function unionHtml(
  union: Union,
  placedById: ReadonlyMap<string, PlacedPerson>,
  { line: color }: LineInks,
): string | null {
  const ends = unionEnds(union, placedById);
  if (ends == null) {
    return null;
  }
  const [first, second] = ends;
  const dashes = union.isPartnership ? ' stroke-dasharray="3 4"' : '';
  return second.x - first.x < cardSize.width + 40
    ? `<path data-spouse="${Math.abs(first.level)}" d="M ${first.x + radiusOf(first)} ${centerY(first)} H ${second.x - radiusOf(second)}" stroke="${color}" stroke-width="2"${dashes}/>`
    : null;
}

type Avatar = PlacedPerson | Vacancy;

type Stroke = { childId: string; level: number; line: string; parentId: string };
