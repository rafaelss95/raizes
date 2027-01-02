import type { CanopyLayout, Limb, PlacedPerson } from '#source/client/tree/canopy-types';
import type { LeafTileLook } from '#source/client/tree/leaf-merging';
import type { SprayShape } from '#source/client/tree/leaf-spray';
import type { ScenePart } from '#source/client/tree/scene-part';
import type { InkPalette } from '#source/client/tree/tree-ink';
import { isGrouped } from '#source/client/tree/canopy-items';
import { cardSize } from '#source/client/tree/canopy-measures';
import { CanopySide, CardSetting, LimbPart, PersonRole } from '#source/client/tree/canopy-types';
import { leafTiles } from '#source/client/tree/leaf-merging';
import { seededRandom } from '#source/client/tree/leaf-spray';
import { scenePart, withUniqueKeys } from '#source/client/tree/scene-part';

export const MOST_GROWING_SPRAYS = 260;
const SPRAY_SPACING = 34;
const drawn: DrawnFoliage = { seeds: new Set() };

export function drawnSprays(): ReadonlySet<string> {
  return drawn.seeds;
}

export function foliage(
  layout: CanopyLayout,
  placedById: ReadonlyMap<string, PlacedPerson>,
  inks: InkPalette,
): Foliage {
  const alongLimbs = layout.limbs.flatMap((limb) => limbSprays(limb, placedById));
  const withParents = new Set(layout.edges.map((edge) => edge.child));
  const crowns = layout.placedPeople.flatMap((placed) =>
    isLeafy(placed) ? crownSprays(placed, layout, !withParents.has(placed.id)) : [],
  );
  const sprays = [alongLimbs, crowns].flat();
  const before = drawn.seeds;
  drawn.seeds = new Set(sprays.map(({ seed }) => seed));
  const added = sprays.filter(({ seed }) => !before.has(seed));
  const growing = added.length > MOST_GROWING_SPRAYS ? [] : added;
  const separate = new Set(sprays.length > MOST_GROWING_SPRAYS ? growing : sprays);
  const still = sprays.flatMap((spray) =>
    separate.has(spray) ? [] : [{ ...spray, inks: inksOf(spray.side, inks) }],
  );
  return {
    sprays: withUniqueKeys(
      [...separate].map((spray) =>
        scenePart(`spray ${spray.seed}`, [spray], { ...spray, inks: inksOf(spray.side, inks) }),
      ),
    ),
    tiles: leafTiles(still),
  };
}

function inksOf(side: CanopySide, inks: InkPalette): ReadonlyArray<string> {
  switch (side) {
    case CanopySide.FATHER:
      return inks.fatherLeaves;
    case CanopySide.MOTHER:
      return inks.motherLeaves;
    case CanopySide.ROOT:
      return inks.neutralLeaves;
  }
}

function hasNeighbor(
  placed: PlacedPerson,
  placedPeople: ReadonlyArray<PlacedPerson>,
  direction: number,
): boolean {
  return placedPeople.some((other) => {
    const distance = other.x - placed.x;
    const isBeside = distance * direction > 0 && Math.abs(distance) < cardSize.width + 40;
    return !isGrouped(other) && isBeside && Math.abs(other.y - placed.y) < 20;
  });
}

function isLeafy({ setting }: PlacedPerson): boolean {
  return setting === CardSetting.LEAFY;
}

function limbSprays(
  { childId, parentId, part, points }: Limb,
  placedById: ReadonlyMap<string, PlacedPerson>,
): ReadonlyArray<Spray> {
  const owner = placedById.get(childId);
  if (owner == null || part === LimbPart.ROOT || points.length <= 6) {
    return [];
  }
  const seed = `${parentId}${childId}`;
  const isOfRoot = owner.role === PersonRole.ROOT;
  const { side } = (isOfRoot ? placedById.get(parentId) : null) ?? owner;
  const sprays: Spray[] = [];
  let distance = 18;
  let direction = seededRandom(seed, 0) > 0.5 ? 1 : -1;
  for (const [index, point] of points.slice(0, -1).entries()) {
    const before = points[index - 1];
    if (before == null) {
      continue;
    }
    const step = { x: point.x - before.x, y: point.y - before.y };
    distance += Math.hypot(step.x, step.y);
    if (distance < SPRAY_SPACING) {
      continue;
    }
    distance = 0;
    direction = -direction;
    sprays.push({
      angle: Math.atan2(step.y, step.x) + direction * (0.75 + 0.4 * seededRandom(seed, index)),
      length: 20 + 16 * seededRandom(`${childId}${parentId}`, index),
      level: Math.abs(owner.level),
      seed: `${seed}${index}`,
      side,
      ...point,
    });
  }
  return sprays;
}

function crownAngles(isCrown: boolean, hasBud: boolean): ReadonlyArray<number> {
  if (!isCrown) {
    return [];
  }
  return hasBud ? [-2.2, -0.95] : [-2.1, -1.57, -1.02];
}

function crownSprays(
  placed: PlacedPerson,
  { buds, placedPeople }: CanopyLayout,
  isCrown: boolean,
): ReadonlyArray<Spray> {
  const { id, side, x, y } = placed;
  const isLeftFree = !hasNeighbor(placed, placedPeople, -1);
  const isRightFree = !hasNeighbor(placed, placedPeople, 1);
  const hasBud = buds.some((bud) => bud.ownerId === id && bud.y < y);
  const base = { level: Math.max(0, placed.level - 1), side };
  const above = [
    crownAngles(isCrown, hasBud),
    isLeftFree ? [-2.75] : [],
    isRightFree ? [-0.4] : [],
  ];
  const upper = above
    .flat()
    .map((angle, index) => ({
      angle: angle + (seededRandom(id, index) - 0.5) * 0.3,
      length: (isCrown ? 42 : 38) + 20 * seededRandom(id, index + 9),
      seed: `${id}${index}`,
      x: x + Math.cos(angle) * 30,
      y: y + 6,
    }));
  const lower = [Math.PI + 0.25, -0.25].map((angle, index) => ({
    angle: angle + (seededRandom(id, index + 22) - 0.5) * 0.5,
    length: 40 + 18 * seededRandom(id, index + 24),
    seed: `${id}l${index}`,
    x: x + Math.cos(angle) * 34,
    y: y + cardSize.height * 0.55 + 24 * (seededRandom(id, index + 20) - 0.5),
  }));
  const [lowerLeft, lowerRight] = lower;
  return [upper, isLeftFree ? (lowerLeft ?? []) : [], isRightFree ? (lowerRight ?? []) : []]
    .flat()
    .map((spray) => Object.assign(spray, base));
}

type DrawnFoliage = { seeds: ReadonlySet<string> };

export type Foliage = {
  sprays: ReadonlyArray<ScenePart<SprayLook>>;
  tiles: ReadonlyArray<ScenePart<LeafTileLook>>;
};

type Spray = {
  angle: number;
  length: number;
  level: number;
  seed: string;
  side: CanopySide;
  x: number;
  y: number;
};

type SprayLevel = { level: number };

export type SprayLook = SprayLevel & SprayShape;
