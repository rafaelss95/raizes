import type { Point } from '#source/client/motion/curves';
import type { CanopySlot } from '#source/client/scenes/print-tree/canopy-slots';
import type { Noise } from '#source/client/scenes/print-tree/print-shapes';
import { FamilySide } from '#source/client/family/family-types';
import { bezierPoints } from '#source/client/motion/curves';

const CELL = 17;
const CROWN_FULLNESS = 2.35;
const FIRST_OPEN_NODE = 26;
const GROWTH_ROUNDS = 260;
const JOIN_POWER = 2.35;
const LIMB_STEP = 3;
const REACH = 17;
const TAKEN = 3.7;
const TARGET_COUNT = 8200;
const TRUNK_TOP = 422;
const TWIG_THINNEST_IN_MILLIMETERS = 0.16;
const TWIG_STEP = 2.6;
export const canopyShape = {
  bottom: 426,
  middle: { x: 210, y: 338 },
  reach: { x: 190, y: 306 },
  root: 503,
};

export function grownBranches(
  slots: ReadonlyArray<CanopySlot>,
  isCovered: (point: Point, margin: number) => boolean,
  noise: Noise,
): ReadonlyArray<BranchNode> {
  const nodes = limbNodes(slots, noise);
  const limbCount = nodes.length;
  growTwigs(nodes, targetsFor(isCovered, noise), noise);
  thicken(nodes, limbCount);
  return nodes;
}

function addNode(nodes: BranchNode[], node: GrowingNode): number {
  nodes.push({ ...node, childCount: 0, radius: 0 });
  const parent = nodes[node.parent];
  if (parent != null) {
    parent.childCount += 1;
  }
  return nodes.length - 1;
}

function crownContains({ x, y }: Point): boolean {
  const { middle, reach } = canopyShape;
  const across = (x - middle.x) / reach.x;
  const up = (middle.y - y) / reach.y;
  const angle = Math.atan2(up, across);
  const edge =
    0.985 +
    0.025 * Math.sin(7 * angle + 1) +
    0.03 * Math.sin(13 * angle) +
    0.02 * Math.sin(23 * angle + 2);
  if (up >= 0) {
    return (
      (Math.abs(across) ** CROWN_FULLNESS + up ** CROWN_FULLNESS) ** (1 / CROWN_FULLNESS) < edge
    );
  }
  const hollow = 48 * Math.exp(-(((x - middle.x) / 60) ** 2));
  const depth = (64 - hollow) * Math.sqrt(Math.max(0, 1 - across ** 2)) + 6;
  return Math.abs(across) < edge && y - middle.y < depth;
}

function growTwigs(nodes: BranchNode[], targets: ReadonlyArray<GrowthTarget>, noise: Noise): void {
  const cells = cellsOf(targets);
  for (const index of nodes.keys()) {
    offerNode(cells, nodes, index);
  }
  for (let round = 0; round < GROWTH_ROUNDS; round += 1) {
    const pulls = new Map<number, Point>();
    for (const { distance, isTaken, nearest, x, y } of targets) {
      const from = nodes[nearest];
      if (isTaken || from == null || distance >= REACH) {
        continue;
      }
      const pull = pulls.get(nearest) ?? { x: 0, y: 0 };
      pull.x += (x - from.x) / distance;
      pull.y += (y - from.y) / distance;
      pulls.set(nearest, pull);
    }
    if (pulls.size === 0) {
      return;
    }
    for (const [parent, pull] of pulls) {
      offerNode(cells, nodes, sproutFrom(nodes, parent, pull, noise));
    }
  }
}

function cellKey(column: number, line: number): string {
  return `${column} ${line}`;
}

function cellsOf(targets: ReadonlyArray<GrowthTarget>): TargetCells {
  const cells = new Map<string, GrowthTarget[]>();
  for (const target of targets) {
    const key = cellKey(Math.floor(target.x / CELL), Math.floor(target.y / CELL));
    const cellTargets = cells.get(key) ?? [];
    cellTargets.push(target);
    cells.set(key, cellTargets);
  }
  return cells;
}

function limbNodes(slots: ReadonlyArray<CanopySlot>, noise: Noise): BranchNode[] {
  const nodes: BranchNode[] = [];
  let last = -1;
  for (let y = canopyShape.root; y > TRUNK_TOP; y -= LIMB_STEP) {
    const x = canopyShape.middle.x + 1.6 * Math.sin(y / 17);
    last = addNode(nodes, { isLimb: true, parent: last, side: null, x, y });
  }
  const ends = new Map([['', last]]);
  for (const slot of slots.slice(1)) {
    ends.set(slot.steps, limbTo(nodes, ends.get(slot.parentSteps) ?? last, slot, noise));
  }
  return nodes;
}

function limbTo(nodes: BranchNode[], from: number, slot: CanopySlot, noise: Noise): number {
  const start = nodes[from] ?? slot;
  const before = nodes[nodes[from]?.parent ?? 0] ?? start;
  const reach = Math.hypot(slot.x - start.x, slot.y - start.y);
  const incoming = unit({ x: start.x - before.x, y: start.y - before.y });
  const outward = unit({ x: slot.x - canopyShape.middle.x, y: slot.y - 428 });
  const curvePoints = bezierPoints(
    [
      start,
      {
        x: start.x + incoming.x * reach * 0.21,
        y: start.y + (incoming.y * 0.55 - 0.45) * reach * 0.38,
      },
      { x: slot.x - outward.x * reach * 0.2, y: slot.y - (outward.y * 0.6 - 0.4) * reach * 0.34 },
      slot,
    ],
    Math.max(8, Math.floor(reach / LIMB_STEP)),
  );
  const phase = noise.between(0, 6);
  const aside = unit({ x: start.y - slot.y, y: slot.x - start.x });
  let last = from;
  for (const [index, point] of curvePoints.entries()) {
    const progress = index / (curvePoints.length - 1);
    const sway = Math.sin(phase + progress * 7) * 1.5 * Math.sin(Math.PI * progress);
    if (index > 0) {
      last = addNode(nodes, {
        isLimb: true,
        parent: last,
        side: slot.side,
        x: point.x + aside.x * sway,
        y: point.y + aside.y * sway,
      });
    }
  }
  return last;
}

function offerNode(cells: TargetCells, nodes: ReadonlyArray<BranchNode>, index: number): void {
  const node = nodes[index];
  if (node == null || index < FIRST_OPEN_NODE) {
    return;
  }
  const column = Math.floor(node.x / CELL);
  const line = Math.floor(node.y / CELL);
  const near = [-1, 0, 1].flatMap((across) =>
    [-1, 0, 1].flatMap((down) => cells.get(cellKey(column + across, line + down)) ?? []),
  );
  for (const target of near) {
    const distance = Math.hypot(target.x - node.x, target.y - node.y);
    if (!target.isTaken && distance < target.distance) {
      Object.assign(target, { distance, isTaken: distance < TAKEN, nearest: index });
    }
  }
}

function sproutFrom(nodes: BranchNode[], parent: number, pull: Point, noise: Noise): number {
  const from = nodes[parent] ?? { side: null, x: 0, y: 0 };
  const toward = unit(pull);
  const direction = unit({ x: toward.x + noise.spread(0.68), y: toward.y + noise.spread(0.68) });
  const x = from.x + direction.x * TWIG_STEP;
  const nearSide = x < canopyShape.middle.x ? FamilySide.FATHER : FamilySide.MOTHER;
  return addNode(nodes, {
    isLimb: false,
    parent,
    side: from.side ?? nearSide,
    x,
    y: from.y + direction.y * TWIG_STEP,
  });
}

function targetsFor(
  isCovered: (point: Point, margin: number) => boolean,
  noise: Noise,
): ReadonlyArray<GrowthTarget> {
  const targets: GrowthTarget[] = [];
  for (let tries = 0; tries < TARGET_COUNT * 3 && targets.length < TARGET_COUNT; tries += 1) {
    const point = { x: noise.between(12, 408), y: noise.between(20, canopyShape.bottom) };
    if (crownContains(point) && !isCovered(point, 1)) {
      targets.push({ ...point, distance: Infinity, isTaken: false, nearest: -1 });
    }
  }
  return targets;
}

function thicken(nodes: ReadonlyArray<BranchNode>, limbCount: number): void {
  const sums = new Float64Array(nodes.length);
  for (const [index, node] of [...nodes.entries()].toReversed()) {
    const sum =
      node.childCount === 0 ? TWIG_THINNEST_IN_MILLIMETERS ** JOIN_POWER : (sums[index] ?? 0);
    node.radius = sum ** (1 / JOIN_POWER);
    if (node.parent >= 0) {
      sums[node.parent] = (sums[node.parent] ?? 0) + sum;
    }
  }
  const [root] = nodes;
  const scale = 12.5 / (root?.radius ?? 1);
  for (const [index, node] of nodes.entries()) {
    node.radius = Math.max(
      TWIG_THINNEST_IN_MILLIMETERS,
      node.radius * (index < limbCount ? scale : Math.min(scale, 1.15)),
    );
  }
}

function unit({ x, y }: Point): Point {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

export type BranchNode = BranchSize & GrowingNode;

type BranchPlace = { isLimb: boolean; parent: number; side: FamilySide | null };

type BranchSize = { childCount: number; radius: number };

type GrowingNode = BranchPlace & Point;

type GrowthTarget = Point & TargetState;

type TargetCells = ReadonlyMap<string, ReadonlyArray<GrowthTarget>>;

type TargetState = { distance: number; isTaken: boolean; nearest: number };
