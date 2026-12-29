import type { CanopyLayout, Limb, PlacedPerson, Union } from '#source/client/tree/canopy-types';
import type { InkPalette } from '#source/client/tree/tree-ink';
import { findPerson } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { bezierPoints, ribbonPath } from '#source/client/motion/curves';
import { foliageHtml } from '#source/client/tree/canopy-foliage';
import { cardSize } from '#source/client/tree/canopy-measures';
import { PersonRole } from '#source/client/tree/canopy-types';
import { currentInks } from '#source/client/tree/tree-ink';

const LEAF_DEFINITION =
  '<defs><g id="engraving-leaf"><path d="M0 0 C 3.500 -4.600 10 -5.200 16 0 C 10 5.200 3.500 4.600 0 0 Z"/><path d="M1 0 H 13.500" fill="none" stroke="var(--paper)" stroke-width=".7" opacity=".7"/></g></defs>';
const roots = [
  { depth: 7, reach: -132, width: 8 },
  { depth: 8, reach: 124, width: 8 },
  { depth: 13, reach: -88, width: 7 },
  { depth: 14, reach: 80, width: 7 },
  { depth: 16, reach: -38, width: 6 },
  { depth: 17, reach: 33, width: 5 },
];

export function canopyDrawingHtml(layout: CanopyLayout): string {
  const inks = currentInks();
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  const boxes = layout.boxes.flatMap(({ height, isFrameless, width, x, y }) =>
    isFrameless
      ? []
      : [
          `<rect x="${x - width / 2}" y="${y}" width="${width}" height="${height}" rx="4" fill="var(--paper)" stroke="var(--plaque-border)"/>`,
        ],
  );
  return [
    LEAF_DEFINITION,
    `<g class="leaves">${foliageHtml(layout, placedById, inks)}</g>`,
    boxes,
    trunkHtml(layout, inks),
    layout.limbs.map((limb) => limbHtml(limb, placedById, inks)),
    layout.unions.map((union) => unionHtml(union, placedById, inks)),
  ]
    .flat()
    .join('');
}

export function isUncertainLink(parentId: string, childId: string): boolean {
  return parentId !== childId && findPerson(parentId)?.proof === Proof.INDEXED;
}

export function unionEnds(
  { firstId, secondId }: Union,
  placedById: ReadonlyMap<string, PlacedPerson>,
): readonly [PlacedPerson, PlacedPerson] | null {
  const first = placedById.get(firstId);
  const second = placedById.get(secondId);
  if (first == null || second == null || first.y !== second.y) {
    return null;
  }
  return first.x <= second.x ? [first, second] : [second, first];
}

function limbHtml(
  { childId, endWidth, parentId, points, startWidth }: Limb,
  placedById: ReadonlyMap<string, PlacedPerson>,
  { limb: color }: InkPalette,
): string {
  const isUncertain = isUncertainLink(parentId, childId);
  const line = points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`);
  const [start = ''] = line;
  const ribbon = ribbonPath(
    points,
    Math.max(1.8, startWidth * 0.58),
    Math.max(1.4, endWidth * 0.5),
  );
  const dashes = isUncertain
    ? `<path d="M ${line.join(' L ')}" fill="none" stroke="var(--paper)" stroke-width="1.4" stroke-dasharray="3 6"/>`
    : '';
  return `<path class="limb" data-tree-level="${placedById.get(childId)?.level ?? 0}" data-origin="${start}" d="${ribbon}" data-parent="${parentId}" data-child="${childId}" data-color="${color}" data-collateral="0" fill="${color}"/>${dashes}`;
}

function trunkHtml(
  { groundY, placedPeople }: CanopyLayout,
  { groove, limb: color }: InkPalette,
): string | null {
  const root = placedPeople.find((placed) => placed.role === PersonRole.ROOT);
  if (root == null) {
    return null;
  }
  const { x } = root;
  const middle = root.y + cardSize.height;
  const top = root.y - 8;
  const rootPaths = roots.map(({ depth, reach, width }) => {
    const side = Math.sign(reach);
    const points = bezierPoints(
      [
        { x: x + side * 7, y: groundY - 24 },
        { x: x + side * (10 + Math.abs(reach) * 0.18), y: groundY - 4 },
        { x: x + reach * 0.6, y: groundY + depth * 0.25 },
        { x: x + reach, y: groundY + depth },
      ],
      16,
    );
    return `<path d="${ribbonPath(points, width, 0.8)}" fill="${color}"/>`;
  });
  const bark = `M ${x - 9} ${top} L ${x + 9} ${top} C ${x + 9} ${middle}, ${x + 8} ${groundY - 40}, ${x + 19} ${groundY} L ${x - 20} ${groundY} C ${x - 8} ${groundY - 38}, ${x - 11} ${middle}, ${x - 9} ${top} Z`;
  const grooves = `M ${x - 4} ${middle + 4} C ${x - 5} ${groundY - 40} ${x - 5} ${groundY - 22} ${x - 12} ${groundY - 2} M ${x + 1} ${middle + 10} C ${x} ${groundY - 36} ${x + 1} ${groundY - 18} ${x} ${groundY + 2} M ${x + 5} ${middle + 2} C ${x + 4} ${groundY - 40} ${x + 5} ${groundY - 20} ${x + 11} ${groundY - 2}`;
  return `<g class="trunk" data-origin="${x} ${groundY}">${rootPaths.join('')}<path d="${bark}" fill="${color}"/><path d="${grooves}" stroke="${groove}" stroke-width=".9" fill="none" stroke-linecap="round"/></g>`;
}

function unionHtml(
  union: Union,
  placedById: ReadonlyMap<string, PlacedPerson>,
  { limb: color }: InkPalette,
): string | null {
  const ends = unionEnds(union, placedById);
  if (ends == null) {
    return null;
  }
  const [first, second] = ends;
  const gap = second.x - first.x - cardSize.width;
  const dashes = union.isPartnership ? ' stroke-dasharray="2 2"' : '';
  return gap > 0 && gap < 40
    ? `<path data-spouse="${Math.abs(first.level)}" d="M ${first.x + cardSize.width / 2 - 2} ${first.y + 29} H ${second.x - cardSize.width / 2 + 2}" stroke="${color}" stroke-width="1.4"${dashes}/>`
    : null;
}
