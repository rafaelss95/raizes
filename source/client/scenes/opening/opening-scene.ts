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
import { groupedBy } from '#source/client/family/grouped';
import { initials } from '#source/client/family/names';
import { descendantDepths } from '#source/client/family/relatives';
import { bezierPoints } from '#source/client/motion/curves';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { openingDurations } from '#source/client/scenes/opening/opening-durations';
import { isCrowded, lonelyLeaves, nodeLeaves } from '#source/client/scenes/opening/opening-leaves';
import { birthTimeAt, descentPace, growthPace } from '#source/client/scenes/opening/opening-pace';
import { placedAncestors, shortName } from '#source/client/scenes/opening/opening-placement';
import { openingRows } from '#source/client/scenes/opening/opening-rows';
import { scenePoints, SIDE_MARGIN_IN_PIXELS } from '#source/client/scenes/opening/opening-shape';
import { greatest, least } from '#source/domain/extremes';

const FACE_DELAY_IN_SECONDS = 0.085;
const FULL_TURN = 6.28;
const MOST_COUNTED_ENDS = 64;
const emptyPlace = { before: 0, count: 1, neighbors: [] } as const;
const LIMB_STEP_COUNT = 30;
const POLLEN_SEED = 'polen';

export function buildOpeningScene(id: string, stage: StageSpace): OpeningScene {
  const people = placedAncestors(id);
  const depth = greatest(people.map(({ level }) => level));
  const grownAt = grownTime(depth);
  const light = grownAt + 0.25;
  const arrival = depth === 0 ? grownAt : light + depth * descentPace(depth);
  const nodes = openingNodes(people, scenePoints(people, depth, stage), { arrival, depth });
  const openNodes = nodes.filter((node) => !isCrowded(node));
  const packedNodes = nodes.filter((node) => isCrowded(node));
  const nodesByLevel = groupedBy(nodes, ({ level }) => level);
  const levels = [...Array.from({ length: depth + 1 }).keys()];
  return {
    arrival,
    boxes: levels.map((level) => levelBox(nodes, level)),
    depth,
    descendantCount: descendantDepths(id).size - 1,
    id,
    leaves: depth === 0 ? lonelyLeaves(id) : openNodes.flatMap((node) => nodeLeaves(node)),
    light,
    nodes,
    packedLeaves: packedNodes
      .flatMap((node) => nodeLeaves(node))
      .toSorted((one, other) => one.moment - other.moment),
    pollenGrains: newPollen(),
    rows: levels.toReversed().map((level) => nodesByLevel.get(level) ?? []),
  };
}

function grownTime(depth: number): number {
  return depth === 0 ? 2.6 : birthTimeAt(depth, depth) + 1.75;
}

function levelBox(nodes: ReadonlyArray<OpeningNode>, level: number): SceneBox {
  const visible = nodes.filter((node) => node.level <= level);
  const positionsX = visible.map(({ x }) => x);
  return {
    bottom: 60,
    left: least(positionsX) - SIDE_MARGIN_IN_PIXELS,
    right: greatest(positionsX) + SIDE_MARGIN_IN_PIXELS,
    top: least(visible.map(({ y }) => y)) - 52,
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
  return 2.4 + 3.4 * Math.sqrt(Math.min(endCount, MOST_COUNTED_ENDS));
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
  points: ReadonlyArray<LimbChild>,
  { arrival, depth }: Span,
): ReadonlyArray<OpeningNode> {
  const rowPlaces = openingRows(people, points);
  return people.map(({ childIndex, id, level, side, endCount }, index) => {
    const { x, y } = points[index] ?? { x: 0, y: 0 };
    const child = childIndex == null ? null : (points[childIndex] ?? null);
    const growthTime = growthPace(depth, level);
    const birthTime = level === 0 ? 0.5 : birthTimeAt(depth, level);
    const { before, count, neighbors } = rowPlaces[index] ?? emptyPlace;
    const firstFaceTime = birthTime + growthTime * 0.66;
    const delay = Math.min(
      FACE_DELAY_IN_SECONDS,
      (arrival - openingDurations.reveal - firstFaceTime) / count,
    );
    const faceTime = firstFaceTime + before * delay;
    return {
      appearsAt: level === 0 ? birthTime : faceTime,
      birthTime,
      child,
      endWidth: limbThickness(endCount) * 0.62,
      givenName: shortName(id),
      growthTime,
      id,
      initials: initials(personOf(id).name),
      level,
      limbPoints: child == null ? [] : limbBetween(child, { x, y }),
      neighbors,
      side,
      startWidth: limbThickness(endCount) * (child?.level === 0 ? 1.5 : 1),
      x,
      y,
    };
  });
}

type Span = { arrival: number; depth: number };
