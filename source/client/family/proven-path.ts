import type { WeakLevel } from '#source/client/family/link-level';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { LinkLevel, parentageLevel, weakLevelBetween } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';

const climbStart: Climb = { knownCount: 0, links: [], weakCount: 0, weakness: 0 };
const weaknesses = { [LinkLevel.PROBABLE]: 2, [LinkLevel.VERY_PROBABLE]: 1 } satisfies Record<
  WeakLevel,
  number
>;
const stepsAbove = rememberedByPerson((childId): ReadonlyArray<ClimbStep> => {
  const knownCount = Number(parentageLevel(childId) != null);
  return parentIds(childId).map((parentId) => {
    const level = weakLevelBetween(parentId, childId);
    const weakness = level == null ? 0 : weaknesses[level];
    return { knownCount, link: { childId, parentId }, weakCount: Number(level != null), weakness };
  });
});

export function pathsFrom(fromId: string): PathFinder {
  const fromClimbs = bestClimbs(fromId);
  return (toId) => pathBetween(fromClimbs, toId);
}

export function provenPath(fromId: string, toId: string): ReadonlyArray<PathLink> | null {
  return pathsFrom(fromId)(toId);
}

function pathBetween(
  fromClimbs: ReadonlyMap<string, Climb>,
  toId: string,
): ReadonlyArray<PathLink> | null {
  const joined = [...bestClimbs(toId)].flatMap(([top, down]) => {
    const up = fromClimbs.get(top);
    return up == null
      ? []
      : [
          {
            knownCount: up.knownCount + down.knownCount,
            links: [up.links, down.links.toReversed()].flat(),
            weakCount: up.weakCount + down.weakCount,
            weakness: up.weakness + down.weakness,
          },
        ];
  });
  let best: Climb | null = null;
  for (const climb of joined) {
    best = isBetter(climb, best) ? climb : best;
  }
  return best?.links ?? null;
}

function bestClimbs(id: string): ReadonlyMap<string, Climb> {
  const best = new Map<string, Climb>([[id, climbStart]]);
  const pending = [id];
  for (const childId of pending) {
    const { knownCount, links, weakCount, weakness } = best.get(childId) ?? climbStart;
    for (const step of stepsAbove(childId)) {
      const { parentId } = step.link;
      const climb = {
        knownCount: knownCount + step.knownCount,
        links: [...links, step.link],
        weakCount: weakCount + step.weakCount,
        weakness: weakness + step.weakness,
      };
      if (isBetter(climb, best.get(parentId) ?? null)) {
        best.set(parentId, climb);
        pending.push(parentId);
      }
    }
  }
  return best;
}

function isBetter(climb: Climb, other: Climb | null): boolean {
  if (other == null) {
    return true;
  }
  const differences = [
    climb.weakCount - other.weakCount,
    climb.weakness - other.weakness,
    climb.knownCount - other.knownCount,
    climb.links.length - other.links.length,
  ];
  return (differences.find((difference) => difference !== 0) ?? 0) < 0;
}

type Climb = {
  knownCount: number;
  links: ReadonlyArray<PathLink>;
  weakCount: number;
  weakness: number;
};

type ClimbStep = { knownCount: number; link: PathLink; weakCount: number; weakness: number };

type PathFinder = (toId: string) => ReadonlyArray<PathLink> | null;

export type PathLink = { childId: string; parentId: string };
