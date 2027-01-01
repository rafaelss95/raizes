import type { Point } from '#source/client/motion/curves';
import type { FamilyLane } from '#source/client/scenes/print-tree/family-lanes';
import type {
  FamilyLayout,
  FamilyLink,
  FamilyRow,
} from '#source/client/scenes/print-tree/family-layout';
import type { Noise } from '#source/client/scenes/print-tree/print-shapes';
import type { PrintShape } from '#source/client/scenes/print-tree/print-types';
import { family } from '#source/client/family/family-store';
import { ancestorDepths } from '#source/client/family/relatives';
import { bezierPoints } from '#source/client/motion/curves';
import { lanesOf } from '#source/client/scenes/print-tree/family-lanes';
import { LinkMark } from '#source/client/scenes/print-tree/family-layout';
import { personOfTile, tileHeight } from '#source/client/scenes/print-tree/family-tiles';
import {
  leafPath,
  linePath,
  noiseFrom,
  roundLinePath,
} from '#source/client/scenes/print-tree/print-shapes';

const LEAF_SPACE = 5;
const LEAF_STEP = 7;
const STRAIGHT_REACH = 34;

export class FamilyVines {
  readonly #inkOf: (id: string) => string;
  readonly #leafPlaces = new Set<string>();
  readonly #leaves: PrintShape[] = [];
  readonly #line = ancestorDepths(family().startPersonId);
  readonly #noise: Noise = noiseFrom('vines');
  readonly #stems: PrintShape[] = [];

  constructor(inkOf: (id: string) => string) {
    this.#inkOf = inkOf;
  }

  grow(row: FamilyRow, { highest, links, rowHeight, rows }: FamilyLayout): void {
    const own = links.filter(({ parentLevel }) => parentLevel === row.level);
    const lanes = lanesOf(own);
    const last = rowHeight - 5.6;
    const first = Math.min(row.bottom + 3, last - 5);
    for (const link of own) {
      const lane = lanes.get(link.parentKey) ?? { isFree: true, share: 0.5 };
      const childTop = rows.find(({ level }) => level === link.childLevel)?.top;
      const siblings = own.filter(({ parentKey }) => parentKey === link.parentKey);
      this.#growStem(link, {
        end: { x: link.toX, y: (childTop ?? row.top + highest) - 2.2 },
        isStraight: isStraight(link, lane, siblings.length),
        laneY: row.top + first + (last - first) * lane.share,
        start: { x: link.fromX, y: row.top + startHeight(link, row) },
      });
    }
  }

  shapes(): ReadonlyArray<PrintShape> {
    return [this.#stems, this.#leaves].flat();
  }

  #growLeaves(points: ReadonlyArray<Point>, ink: string): void {
    let walked = 0;
    let turn = 1;
    for (const [index, point] of points.entries()) {
      const before = points[index - 1] ?? point;
      walked += Math.hypot(point.x - before.x, point.y - before.y);
      const place = `${Math.round(point.x / LEAF_SPACE)} ${Math.round(point.y / LEAF_SPACE)}`;
      if (walked < LEAF_STEP || this.#leafPlaces.has(place)) {
        continue;
      }
      walked = 0;
      this.#leafPlaces.add(place);
      turn = -turn;
      const angle = Math.atan2(point.y - before.y, point.x - before.x);
      this.#leaves.push({
        fill: ink,
        opacity: this.#noise.pick([0.55, 0.7, 0.85]),
        path: leafPath(
          point,
          angle + turn * 0.84 + this.#noise.spread(0.3),
          this.#noise.between(3.2, 4.6),
        ),
      });
    }
  }

  #growStem({ childId, mark }: FamilyLink, stem: Stem): void {
    const isListed = mark === LinkMark.LISTED;
    const isWeak = mark === LinkMark.WEAK;
    const depth = this.#line.get(childId);
    const ink = this.#inkOf(childId);
    const lineWidth = depth != null && depth < 4 ? 1.5 : 1.15;
    const points = stem.isStraight ? curvedPoints(stem) : lanePoints(stem);
    this.#stems.push({
      ...(isWeak && { dash: [2, 1.6] }),
      path: isWeak ? linePath(points) : roundLinePath(points),
      stroke: ink,
      width: depth == null || isListed ? 0.8 : lineWidth,
    });
    if (!isWeak) {
      this.#growLeaves(stem.isStraight ? points : points.slice(8, -8), ink);
    }
  }
}

function curvedPoints({ end, start }: Stem): ReadonlyArray<Point> {
  const bend = { x: start.x, y: Math.min(start.y + 9, end.y - 4) };
  const reach = (end.y - bend.y) * 0.55;
  const curvePoints = bezierPoints(
    [bend, { x: bend.x, y: bend.y + reach }, { x: end.x, y: end.y - reach }, end],
    24,
  );
  return [start, ...curvePoints];
}

function isStraight({ fromX, toX }: FamilyLink, { isFree }: FamilyLane, count: number): boolean {
  const reach = Math.abs(toX - fromX);
  return reach < 1.2 || (isFree && count === 1 && reach < STRAIGHT_REACH);
}

function cornerPoints(from: Point, middle: Point, to: Point): ReadonlyArray<Point> {
  return bezierPoints([from, middle, middle, to], 6);
}

function lanePoints({ end, laneY, start }: Stem): ReadonlyArray<Point> {
  const direction = Math.sign(end.x - start.x);
  const radius = Math.min(3.4, Math.abs(end.x - start.x) / 2);
  const first = { x: start.x + direction * radius, y: laneY };
  const last = { x: end.x - direction * radius, y: laneY };
  const count = Math.max(1, Math.round(Math.abs(last.x - first.x) / 2));
  const middlePoints = Array.from({ length: count }, (_item, index) => ({
    x: first.x + ((last.x - first.x) * index) / count,
    y: laneY,
  }));
  return [
    start,
    cornerPoints({ x: start.x, y: laneY - radius }, { x: start.x, y: laneY }, first),
    middlePoints.slice(1),
    cornerPoints(last, { x: end.x, y: laneY }, { x: end.x, y: laneY + radius }),
    end,
  ].flat();
}

function startHeight({ parentIds }: FamilyLink, { blocks }: FamilyRow): number {
  if (parentIds.length > 1) {
    return 6.4;
  }
  const tiles = blocks.flatMap((block) => block.tiles.map(({ tile }) => tile));
  const own = tiles.find((tile) => {
    const person = personOfTile(tile);
    return person != null && parentIds.includes(person.id);
  });
  return own == null ? 6.4 : tileHeight(own) + 1.5;
}

type Stem = { end: Point; isStraight: boolean; laneY: number; start: Point };
