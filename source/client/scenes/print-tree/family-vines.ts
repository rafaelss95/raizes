import type { Point } from '#source/client/motion/curves';
import type { FamilyLane } from '#source/client/scenes/print-tree/family-lanes';
import type { FamilyLayout, FamilyRow } from '#source/client/scenes/print-tree/family-layout';
import type { FamilyLink } from '#source/client/scenes/print-tree/family-links';
import type { RoutePart } from '#source/client/scenes/print-tree/family-routes';
import type { Noise } from '#source/client/scenes/print-tree/print-shapes';
import type { PrintShape } from '#source/client/scenes/print-tree/print-types';
import { family } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { ancestorDepths } from '#source/client/family/relatives';
import { bezierPoints } from '#source/client/motion/curves';
import { laneSpace } from '#source/client/scenes/print-tree/family-layout';
import { LinkMark } from '#source/client/scenes/print-tree/family-links';
import { personOfTile, tileHeight } from '#source/client/scenes/print-tree/family-tiles';
import {
  leafPath,
  linePath,
  noiseFrom,
  roundLinePath,
} from '#source/client/scenes/print-tree/print-shapes';

const HALF = 0.5;
const LARGEST_TURN = 3.4;
const LEAF_SPACE = 5;
const LEAF_STEP = 7;
const SHORTEST_SIDE = 0.01;
const STRAIGHT_REACH = 34;

export class FamilyVines {
  readonly #inkOf: (id: string) => string;
  readonly #leafPlaces = new Set<string>();
  readonly #leaves = new Map<string, LeafGroup>();
  readonly #line = ancestorDepths(family().startPersonId);
  readonly #noise: Noise = noiseFrom('vines');
  readonly #stems: PrintShape[] = [];

  constructor(inkOf: (id: string) => string) {
    this.#inkOf = inkOf;
  }

  grow(layout: FamilyLayout): void {
    const { routes, rows, scale } = layout;
    const rowOf = new Map(rows.map((row) => [row.level, row]));
    const siblings = groupedBy(routes.routes, ({ link }) => link.parentKey);
    const placedLanes = lanePlacesOf(layout);
    const ordered = routes.routes.toSorted(
      (one, other) => one.link.parentLevel - other.link.parentLevel,
    );
    for (const { fromX, link, parts } of ordered) {
      const row = rowOf.get(link.parentLevel);
      const childRow = rowOf.get(link.childLevel);
      if (row == null || childRow == null) {
        continue;
      }
      const lanes = placedLanes(parts);
      const ends = {
        end: { x: lanes.at(-1)?.x ?? fromX, y: childRow.top - 2.2 },
        start: { x: fromX, y: row.top + startHeight(link, row) },
      };
      const isStraight =
        lanes.length === 1 &&
        isStraightLink(
          Math.abs(ends.end.x - fromX),
          routes.lanes.get(link.parentLevel)?.get(link.parentKey),
          siblings.get(link.parentKey)?.length,
        );
      this.#growStem(link, stemOf({ ...ends, lanes }, isStraight), scale);
    }
  }

  shapes(): ReadonlyArray<PrintShape> {
    const leaves = [...this.#leaves.values()].map(({ fill, opacity, paths }) => ({
      fill,
      opacity,
      path: paths.join(''),
    }));
    return [this.#stems, leaves].flat();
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
      const opacity = this.#noise.pick([0.55, 0.7, 0.85]);
      const key = `${ink} ${opacity}`;
      const group = this.#leaves.get(key) ?? { fill: ink, opacity, paths: [] };
      group.paths.push(
        leafPath(
          point,
          angle + turn * 0.84 + this.#noise.spread(0.3),
          this.#noise.between(3.2, 4.6),
        ),
      );
      this.#leaves.set(key, group);
    }
  }

  #growStem({ childId, mark }: FamilyLink, { isStraight, points }: Stem, scale: number): void {
    const isListed = mark === LinkMark.LISTED;
    const isWeak = mark === LinkMark.WEAK;
    const depth = this.#line.get(childId);
    const ink = this.#inkOf(childId);
    const lineWidth = depth != null && depth < 4 ? 1.5 : 1.15;
    this.#stems.push({
      ...(isWeak && { dash: [2, 1.6] }),
      path: isWeak ? linePath(points) : roundLinePath(points),
      stroke: ink,
      width: (depth == null || isListed ? 0.8 : lineWidth) * scale,
    });
    if (!isWeak) {
      this.#growLeaves(isStraight ? points : points.slice(8, -8), ink);
    }
  }
}

function curvedPoints({ end, start }: StemEnds): ReadonlyArray<Point> {
  const bend = { x: start.x, y: Math.min(start.y + 9, end.y - 4) };
  const reach = (end.y - bend.y) * 0.55;
  const curvePoints = bezierPoints(
    [bend, { x: bend.x, y: bend.y + reach }, { x: end.x, y: end.y - reach }, end],
    24,
  );
  return [start, ...curvePoints];
}

function isStraightLink(reach: number, lane: FamilyLane | undefined, count = 1): boolean {
  return reach < 1.2 || (lane?.isFree !== false && count === 1 && reach < STRAIGHT_REACH);
}

function cornerPoints(from: Point, middle: Point, to: Point): ReadonlyArray<Point> {
  return bezierPoints([from, middle, middle, to], 6);
}

function lanePlacesOf({
  paper,
  routes,
  rows,
}: FamilyLayout): (parts: ReadonlyArray<RoutePart>) => ReadonlyArray<Point> {
  const [oldest] = rows;
  const rooms = new Map(
    rows.map(({ bottom, height, level, top }) => [
      level,
      { end: top + height, start: top + bottom },
    ]),
  );
  const above = { end: oldest?.top ?? 0, start: paper.top - laneSpace.below };
  return (parts) =>
    parts.map(({ key, level, toX }) => {
      const { end, start } = rooms.get(level) ?? above;
      const share = routes.lanes.get(level)?.get(key)?.share ?? HALF;
      const last = end - laneSpace.below;
      const first = Math.min(start + laneSpace.above, last - laneSpace.shortest);
      return { x: toX, y: first + (last - first) * share };
    });
}

function lanePoints({ end, lanes, start }: LaneStem): ReadonlyArray<Point> {
  const corners = lanes.flatMap(({ x, y }, index) => [
    { x: lanes[index - 1]?.x ?? start.x, y },
    { x, y },
  ]);
  const stops = [start, corners, end].flat();
  const turned = corners.map((corner, index) => {
    const before = stops[index] ?? corner;
    const after = stops[index + 2] ?? corner;
    const radius = Math.min(
      LARGEST_TURN,
      distance(before, corner) / 2,
      distance(corner, after) / 2,
    );
    return cornerPoints(toward(corner, before, radius), corner, toward(corner, after, radius));
  });
  const middles = turned.map((points, index) => {
    const [next] = turned[index + 1] ?? [];
    const last = points.at(-1);
    return next == null || last == null || index % 2 === 1
      ? points
      : [points, stepsBetween(last, next)].flat();
  });
  return [start, middles, end].flat(2);
}

function distance(one: Point, other: Point): number {
  return Math.hypot(one.x - other.x, one.y - other.y);
}

function stemOf(stem: LaneStem, isStraight: boolean): Stem {
  return { isStraight, points: isStraight ? curvedPoints(stem) : lanePoints(stem) };
}

function stepsBetween(from: Point, to: Point): ReadonlyArray<Point> {
  const count = Math.max(1, Math.round(distance(from, to) / 2));
  return Array.from({ length: count - 1 }, (_step, index) => {
    const share = (index + 1) / count;
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  });
}

function toward(from: Point, to: Point, length: number): Point {
  const share = length / Math.max(length, distance(from, to), SHORTEST_SIDE);
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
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

type LanePlaces = { lanes: ReadonlyArray<Point> };

type LaneStem = LanePlaces & StemEnds;

type LeafGroup = { fill: string; opacity: number; paths: string[] };

type Stem = { isStraight: boolean; points: ReadonlyArray<Point> };

type StemEnds = { end: Point; start: Point };
