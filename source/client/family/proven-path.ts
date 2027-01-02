import type { WeakLevel } from '#source/client/family/link-level';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { LinkLevel, parentageLevel, weakLevelBetween } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';

const climbStart: Climb = { knownCount: 0, last: null, length: 0, weakCount: 0, weakness: 0 };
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
export const pathsFrom = rememberedByPerson((fromId): PathFinder => {
  const fromClimbs = bestClimbs(fromId);
  return (toId) => pathBetween(fromClimbs, toId);
});

export function provenPath(fromId: string, toId: string): ReadonlyArray<PathLink> | null {
  return pathsFrom(fromId)(toId);
}

function pathBetween(
  fromClimbs: ReadonlyMap<string, Climb>,
  toId: string,
): ReadonlyArray<PathLink> | null {
  let best: Meeting | null = null;
  for (const [top, down] of bestClimbs(toId)) {
    const up = fromClimbs.get(top);
    if (up == null) {
      continue;
    }
    const meeting = {
      down,
      knownCount: up.knownCount + down.knownCount,
      length: up.length + down.length,
      up,
      weakCount: up.weakCount + down.weakCount,
      weakness: up.weakness + down.weakness,
    };
    best = isBetter(meeting, best) ? meeting : best;
  }
  return best == null ? null : [linksDownTo(best.up).toReversed(), linksDownTo(best.down)].flat();
}

function bestClimbs(id: string): ReadonlyMap<string, Climb> {
  const best = new Map<string, Climb>([[id, climbStart]]);
  const pending = [id];
  for (const childId of pending) {
    const below = best.get(childId) ?? climbStart;
    for (const { knownCount, link, weakCount, weakness } of stepsAbove(childId)) {
      const { parentId } = link;
      const climb = {
        knownCount: below.knownCount + knownCount,
        last: { below: below.last, link },
        length: below.length + 1,
        weakCount: below.weakCount + weakCount,
        weakness: below.weakness + weakness,
      };
      if (isBetter(climb, best.get(parentId) ?? null)) {
        best.set(parentId, climb);
        pending.push(parentId);
      }
    }
  }
  return best;
}

function isBetter(one: PathCost, other: PathCost | null): boolean {
  if (other == null) {
    return true;
  }
  const difference =
    one.weakCount - other.weakCount ||
    one.weakness - other.weakness ||
    one.knownCount - other.knownCount ||
    one.length - other.length;
  return difference < 0;
}

function linksDownTo({ last }: Climb): ReadonlyArray<PathLink> {
  const links: PathLink[] = [];
  for (let step = last; step != null; step = step.below) {
    links.push(step.link);
  }
  return links;
}

type Climb = ClimbEnd & PathCost;

type ClimbEnd = { last: LinkChain | null };

type ClimbStep = { knownCount: number; link: PathLink; weakCount: number; weakness: number };

type LinkChain = { below: LinkChain | null; link: PathLink };

type Meeting = MeetingClimbs & PathCost;

type MeetingClimbs = { down: Climb; up: Climb };

type PathCost = { knownCount: number; length: number; weakCount: number; weakness: number };

type PathFinder = (toId: string) => ReadonlyArray<PathLink> | null;

export type PathLink = { childId: string; parentId: string };
