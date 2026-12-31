import { isWeakLinkBetween, parentageLevel } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';

const climbStart: Climb = { knownCount: 0, links: [], weakCount: 0 };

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
    const { knownCount, links, weakCount } = best.get(childId) ?? climbStart;
    for (const parentId of parentIds(childId)) {
      const climb = {
        knownCount: knownCount + Number(parentageLevel(childId) != null),
        links: [...links, { childId, parentId }],
        weakCount: weakCount + Number(isWeakLinkBetween(parentId, childId)),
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
    climb.knownCount - other.knownCount,
    climb.links.length - other.links.length,
  ];
  return (differences.find((difference) => difference !== 0) ?? 0) < 0;
}

type Climb = { knownCount: number; links: ReadonlyArray<PathLink>; weakCount: number };

type PathFinder = (toId: string) => ReadonlyArray<PathLink> | null;

export type PathLink = { childId: string; parentId: string };
