import type { Point } from '#source/client/motion/curves';
import type { DrawnLeaf, SprayShape } from '#source/client/tree/leaf-spray';
import { groupedBy } from '#source/client/family/grouped';
import { laterContents } from '#source/client/tree/later-contents';
import { drawnSpray } from '#source/client/tree/leaf-spray';
import { areaAttribute } from '#source/client/tree/world-area';

const TILE_IN_PIXELS = 200;
const VEIN_WIDTH_IN_PIXELS = 0.58;
const vein = { end: 13.5, start: 1 };
const leafCurves = [
  [
    { x: 3.5, y: -4.6 },
    { x: 10, y: -5.2 },
    { x: 16, y: 0 },
  ],
  [
    { x: 10, y: 5.2 },
    { x: 3.5, y: 4.6 },
    { x: 0, y: 0 },
  ],
];

export function mergedLeavesHtml(sprays: ReadonlyArray<SprayShape>, stemColor: string): string {
  const tiles = groupedBy(
    sprays,
    ({ x, y }) => `${Math.floor(x / TILE_IN_PIXELS)} ${Math.floor(y / TILE_IN_PIXELS)}`,
  );
  return [...tiles]
    .map(([key, ofTile]) => {
      const contents = laterContents(`leaves:${key}`, () => leavesHtml(ofTile, stemColor));
      return `<g ${contents} ${areaAttribute(ofTile)}></g>`;
    })
    .join('');
}

function addSpray({ pathsByInk, stems, veins }: LeafTile, spray: SprayShape): void {
  const { leaves, stemPath } = drawnSpray(spray);
  stems.push(stemPath);
  for (const leaf of leaves) {
    const place = placeOn(leaf);
    const paths = pathsByInk.get(leaf.ink) ?? [];
    pathsByInk.set(leaf.ink, paths);
    const curves = leafCurves.map((points) => `C${points.map((point) => place(point)).join(' ')}`);
    paths.push(`M${place({ x: 0, y: 0 })}${curves.join('')}Z`);
    veins.push(`M${place({ x: vein.start, y: 0 })}L${place({ x: vein.end, y: 0 })}`);
  }
}

function placeOn({ direction, size, x, y }: DrawnLeaf): (point: Point) => string {
  const across = Math.cos(direction) * size;
  const down = Math.sin(direction) * size;
  return (point) =>
    `${(x + point.x * across - point.y * down).toFixed(1)} ${(y + point.x * down + point.y * across).toFixed(1)}`;
}

function leavesHtml(sprays: ReadonlyArray<SprayShape>, stemColor: string): string {
  const tile: LeafTile = { pathsByInk: new Map(), stems: [], veins: [] };
  for (const spray of sprays) {
    addSpray(tile, spray);
  }
  const { pathsByInk, stems, veins } = tile;
  const leaves = [...pathsByInk].map(
    ([ink, paths]) => `<path d="${paths.join('')}" fill="${ink}"/>`,
  );
  return `<path d="${stems.join('')}" fill="none" stroke="${stemColor}" stroke-width="1.1" stroke-linecap="round"/>${leaves.join('')}<path d="${veins.join('')}" fill="none" stroke="var(--paper)" stroke-width="${VEIN_WIDTH_IN_PIXELS}" opacity=".7"/>`;
}

type LeafTile = { pathsByInk: Map<string, string[]>; stems: string[]; veins: string[] };
