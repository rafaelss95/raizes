import { greatest } from '#source/domain/extremes';

const NEAR = 2;
const TOLERANCE = 0.3;

export function lanesOf(links: ReadonlyArray<LaneLink>): ReadonlyMap<string, FamilyLane> {
  const groups = linkGroups(links);
  const above = new Map(groups.map((group) => [group.key, new Set<string>()]));
  for (const [index, one] of groups.entries()) {
    for (const other of groups.slice(index + 1)) {
      if (one.high < other.low - NEAR || other.high < one.low - NEAR) {
        continue;
      }
      const isOtherAbove = crossings(other, one) < crossings(one, other);
      const [upper, lower] = isOtherAbove ? [other, one] : [one, other];
      above.get(lower.key)?.add(upper.key);
    }
  }
  const lanes = new Map<string, number>();
  for (const { key } of groups) {
    laneFor(key, above, lanes, new Set());
  }
  const highest = greatest([...lanes.values()]);
  const last = Math.max(1, highest);
  const crowded = new Set<string>();
  for (const keys of above.values()) {
    for (const key of keys) {
      crowded.add(key);
    }
  }
  return new Map(
    groups.map(({ key }) => [
      key,
      {
        isFree: above.get(key)?.size === 0 && !crowded.has(key),
        share: highest === 0 ? 0.5 : (lanes.get(key) ?? 0) / last,
      },
    ]),
  );
}

function crossings(upper: LinkGroup, lower: LinkGroup): number {
  const isInside = (x: number, { high, low }: LinkGroup): boolean =>
    x > low + TOLERANCE && x < high - TOLERANCE;
  const down = upper.ends.filter((x) => isInside(x, lower)).length;
  return down + (isInside(lower.start, upper) ? 1 : 0);
}

function laneFor(
  key: string,
  above: ReadonlyMap<string, ReadonlySet<string>>,
  lanes: Map<string, number>,
  waiting: ReadonlySet<string>,
): number {
  const known = lanes.get(key);
  if (known != null || waiting.has(key)) {
    return known ?? -1;
  }
  const uppers = [...(above.get(key) ?? [])].map((upper) =>
    laneFor(upper, above, lanes, new Set([[...waiting], key].flat())),
  );
  const lane = Math.max(-1, greatest(uppers)) + 1;
  lanes.set(key, lane);
  return lane;
}

function linkGroups(links: ReadonlyArray<LaneLink>): ReadonlyArray<LinkGroup> {
  const groups = new Map<string, LinkGroup>();
  for (const { fromX, parentKey, toX } of links) {
    const group = groups.get(parentKey) ?? {
      ends: [],
      high: fromX,
      key: parentKey,
      low: fromX,
      start: fromX,
    };
    group.ends.push(toX);
    group.high = Math.max(group.high, toX);
    group.low = Math.min(group.low, toX);
    groups.set(parentKey, group);
  }
  return [...groups.values()].toSorted((one, other) => one.start - other.start);
}

export type FamilyLane = { isFree: boolean; share: number };

export type LaneLink = { fromX: number; parentKey: string; toX: number };

type LinkGroup = { ends: number[]; high: number; key: string; low: number; start: number };
