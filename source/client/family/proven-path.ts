import { isWeakLink } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';

export function provenPath(fromId: string, toId: string): ReadonlyArray<PathLink> | null {
  const fromClimbs = bestClimbs(fromId);
  const joined = [...bestClimbs(toId)].flatMap(([top, down]) => {
    const up = fromClimbs.get(top);
    return up == null
      ? []
      : [
          {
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
  const best = new Map<string, Climb>([[id, { links: [], weakCount: 0 }]]);
  const pending = [id];
  for (const childId of pending) {
    const { links, weakCount } = best.get(childId) ?? { links: [], weakCount: 0 };
    for (const parentId of parentIds(childId)) {
      const climb = {
        links: [...links, { childId, parentId }],
        weakCount: weakCount + Number(isWeakLink(childId)),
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
  if (other == null || climb.weakCount !== other.weakCount) {
    return other == null || climb.weakCount < other.weakCount;
  }
  return climb.links.length < other.links.length;
}

type Climb = { links: ReadonlyArray<PathLink>; weakCount: number };

export type PathLink = { childId: string; parentId: string };
