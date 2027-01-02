const ROUND_COUNT = 400;
const LOOSE_WEIGHT = 0.001;

export function spacedRows(
  rows: ReadonlyArray<SpacedRow>,
  springs: ReadonlyArray<Spring>,
  roundCount = ROUND_COUNT,
): ReadonlyMap<string, number> {
  const pulls = pullsOf(springs);
  const middles = new Map(
    rows.flatMap(({ items, low }) => {
      const places = stackedPlaces(items);
      return items.map(({ key }, index) => [key, low + (places[index] ?? 0)] as const);
    }),
  );
  const sweepRows = [rows, rows.toReversed()].flat();
  for (let round = 0; round < roundCount; round += 1) {
    for (const row of sweepRows) {
      settleRow(row, pulls, middles);
    }
  }
  return middles;
}

export function stackedLength(items: ReadonlyArray<SpacedItem>): number {
  return stackedPlaces(items).at(-1) ?? 0;
}

function mergedGroups(wishes: ReadonlyArray<Wish>): ReadonlyArray<WishGroup> {
  const groups: WishGroup[] = [];
  for (const { place, weight } of wishes) {
    let group = { count: 1, place, weight };
    for (let last = groups.at(-1); last != null && last.place > group.place; last = groups.at(-1)) {
      const total = last.weight + group.weight;
      group = {
        count: last.count + group.count,
        place: (last.place * last.weight + group.place * group.weight) / total,
        weight: total,
      };
      groups.pop();
    }
    groups.push(group);
  }
  return groups;
}

function pullsOf(springs: ReadonlyArray<Spring>): ReadonlyMap<string, ReadonlyArray<Pull>> {
  const pulls = new Map<string, Pull[]>();
  const add = (key: string, pull: Pull): void => {
    const known = pulls.get(key) ?? [];
    known.push(pull);
    pulls.set(key, known);
  };
  for (const { from, fromOffset, to, toOffset, weight } of springs) {
    add(from, { offset: toOffset - fromOffset, to, weight });
    add(to, { offset: fromOffset - toOffset, to: from, weight });
  }
  return pulls;
}

function settleRow(
  { high, isRound, items, low }: SpacedRow,
  pulls: ReadonlyMap<string, ReadonlyArray<Pull>>,
  middles: Map<string, number>,
): void {
  const places = stackedPlaces(items);
  const wishes = items.map(({ key }, index) => {
    let total = (middles.get(key) ?? 0) * LOOSE_WEIGHT;
    let weight = LOOSE_WEIGHT;
    for (const pull of pulls.get(key) ?? []) {
      total += ((middles.get(pull.to) ?? 0) + pull.offset) * pull.weight;
      weight += pull.weight;
    }
    return { place: total / weight - (places[index] ?? 0), weight };
  });
  const groups = mergedGroups(wishes);
  const window = isRound === true ? roundWindow(groups, high - low) : { high, low };
  const lastPlace = isRound === true ? 0 : (places.at(-1) ?? 0);
  const settled = groups.flatMap(({ count, place }) =>
    Array.from({ length: count }, () =>
      Math.max(window.low, Math.min(place, Math.max(window.low, window.high - lastPlace))),
    ),
  );
  for (const [index, { key }] of items.entries()) {
    middles.set(key, (settled[index] ?? 0) + (places[index] ?? 0));
  }
}

function roundWindow(groups: ReadonlyArray<WishGroup>, slack: number): PlaceWindow {
  let total = 0;
  let weight = 0;
  for (const group of groups) {
    total += group.place * group.weight;
    weight += group.weight;
  }
  const middle = total / weight;
  const reach = Math.max(0, slack) / 2;
  return { high: middle + reach, low: middle - reach };
}

function stackedPlaces(items: ReadonlyArray<SpacedItem>): ReadonlyArray<number> {
  let place = 0;
  return items.map(({ gap, width }, index) => {
    const before = items[index - 1];
    place += before == null ? 0 : (before.width + width) / 2 + Math.max(gap, before.gap);
    return place;
  });
}

type GroupSize = { count: number };

type PlaceWindow = { high: number; low: number };

type Pull = { offset: number; to: string; weight: number };

type RowItems = { isRound?: boolean; items: ReadonlyArray<SpacedItem> };

export type SpacedItem = { gap: number; key: string; width: number };

export type SpacedRow = PlaceWindow & RowItems;

export type Spring = {
  from: string;
  fromOffset: number;
  to: string;
  toOffset: number;
  weight: number;
};

type Wish = { place: number; weight: number };

type WishGroup = GroupSize & Wish;
