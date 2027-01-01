import type { Point } from '#source/client/motion/curves';
import type { PlacedPerson } from '#source/client/scenes/opening/opening-placement';
import type {
  LimbChild,
  OpeningNode,
  OpeningScene,
  Pollen,
  SceneBox,
  StageSpace,
} from '#source/client/scenes/opening/opening-types';
import { personOf } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { descendantDepths } from '#source/client/family/relatives';
import { bezierPoints } from '#source/client/motion/curves';
import { clamp } from '#source/client/motion/easing';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { openingDurations } from '#source/client/scenes/opening/opening-durations';
import { lonelyLeaves, nodeLeaves } from '#source/client/scenes/opening/opening-leaves';
import { placedAncestors, shortName } from '#source/client/scenes/opening/opening-placement';

const FACE_DELAY_IN_SECONDS = 0.085;
const FULL_TURN = 6.28;
const LIMB_STEP_COUNT = 30;
const POLLEN_SEED = 'polen';
const SIDE_MARGIN_IN_PIXELS = 46;
const levelHeights = [0, 146, 256, 356, 448, 534, 616] as const;

export function buildOpeningScene(id: string, stage: StageSpace): OpeningScene {
  const people = placedAncestors(id);
  const depth = Math.max(...people.map(({ level }) => level));
  const grownAt = grownTime(depth);
  const light = grownAt + 0.25;
  const arrival = depth === 0 ? grownAt : light + depth * openingDurations.descent;
  const nodes = openingNodes(people, stretchOf(people, depth, stage), arrival);
  return {
    arrival,
    boxes: [...Array.from({ length: depth + 1 }).keys()].map((level) => levelBox(nodes, level)),
    depth,
    descendantCount: descendantDepths(id).size - 1,
    id,
    leaves: depth === 0 ? lonelyLeaves(id) : nodes.flatMap((node) => nodeLeaves(node)),
    light,
    nodes,
    pollenGrains: newPollen(),
  };
}

function grownTime(depth: number): number {
  return depth === 0
    ? 2.6
    : openingDurations.beginning + (depth - 1) * openingDurations.generation + 1.75;
}

function heightOf(level: number): number {
  return levelHeights[level] ?? levelHeights.at(-1) ?? 0;
}

function levelBox(nodes: ReadonlyArray<OpeningNode>, level: number): SceneBox {
  const visible = nodes.filter((node) => node.level <= level);
  const positionsX = visible.map(({ x }) => x);
  return {
    bottom: 60,
    left: Math.min(...positionsX) - SIDE_MARGIN_IN_PIXELS,
    right: Math.max(...positionsX) + SIDE_MARGIN_IN_PIXELS,
    top: Math.min(...visible.map(({ y }) => y)) - 52,
  };
}

function limbBetween(child: LimbChild, node: Point): ReadonlyArray<Point> {
  const height = child.y - node.y;
  const [childBend, parentBend] = child.level === 0 ? [0.84, 0.62] : [0.62, 0.55];
  return bezierPoints(
    [
      { x: child.x, y: child.y },
      { x: child.x, y: child.y - height * childBend },
      { x: node.x, y: node.y + height * parentBend },
      { x: node.x, y: node.y },
    ],
    LIMB_STEP_COUNT,
  );
}

function limbThickness(endCount: number): number {
  return 2.4 + 3.4 * Math.sqrt(endCount);
}

function newPollen(): ReadonlyArray<Pollen> {
  return [...Array.from({ length: 46 }).keys()].map((index) => ({
    phase: seededNoise(POLLEN_SEED, index) * FULL_TURN,
    size: 2 + seededNoise(POLLEN_SEED, index + 100) * 5,
    speed: 8 + seededNoise(POLLEN_SEED, index + 50) * 18,
    x: seededNoise(POLLEN_SEED, index + 150),
    y: seededNoise(POLLEN_SEED, index + 200),
  }));
}

function openingNodes(
  people: ReadonlyArray<PlacedPerson>,
  stretch: Point,
  arrival: number,
): ReadonlyArray<OpeningNode> {
  const points = people.map(({ id, level, x }) => {
    const sway = level === 0 ? 0 : (seededNoise(id, 5) - 0.5) * 18;
    return { level, x: x * stretch.x, y: (-heightOf(level) + sway) * stretch.y };
  });
  return people.map(({ childIndex, id, level, side, endCount }, index) => {
    const { x, y } = points[index] ?? { x: 0, y: 0 };
    const child = childIndex == null ? null : (points[childIndex] ?? null);
    const birthTime =
      level === 0 ? 0.5 : openingDurations.beginning + (level - 1) * openingDurations.generation;
    const generationPoints = points.filter((point) => point.level === level);
    const before = generationPoints.filter((point) => point.x < x).length;
    const firstFaceTime = birthTime + openingDurations.generation * 0.66;
    const delay = Math.min(
      FACE_DELAY_IN_SECONDS,
      (arrival - openingDurations.reveal - firstFaceTime) / generationPoints.length,
    );
    const faceTime = firstFaceTime + before * delay;
    return {
      appearsAt: level === 0 ? birthTime : faceTime,
      birthTime,
      child,
      endWidth: limbThickness(endCount) * 0.62,
      givenName: shortName(id),
      id,
      initials: initials(personOf(id).name),
      level,
      limbPoints: child == null ? [] : limbBetween(child, { x, y }),
      side,
      startWidth: limbThickness(endCount) * (child?.level === 0 ? 1.5 : 1),
      x,
      y,
    };
  });
}

function stretchOf(
  people: ReadonlyArray<PlacedPerson>,
  depth: number,
  { footer, height, top, width }: StageSpace,
): Point {
  const positionsX = people.map(({ x }) => x);
  const sceneWidth = Math.max(...positionsX) - Math.min(...positionsX) + SIDE_MARGIN_IN_PIXELS * 2;
  const sceneHeight = heightOf(depth) + 116;
  const gap = (((height - top - footer) / (width - 12)) * sceneWidth) / sceneHeight;
  return { x: clamp(1 / gap, 1, 1.8), y: depth > 1 ? clamp(gap, 1, 1.42) : 1 };
}
