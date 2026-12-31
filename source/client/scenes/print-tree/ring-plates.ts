import type { FamilySide } from '#source/client/family/family-types';
import type { SpacedRow, Spring } from '#source/client/scenes/print-tree/row-spacing';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { ancestorDepths } from '#source/client/family/relatives';
import {
  ancestorCouples,
  ancestorSides,
  coupleKey,
} from '#source/client/scenes/print-tree/ancestor-couples';
import { LetterStyle, textWidth } from '#source/client/scenes/print-tree/letter-outlines';
import {
  posterDates,
  posterName,
  wrappedLines,
} from '#source/client/scenes/print-tree/print-names';
import { spacedRows, stackedLength } from '#source/client/scenes/print-tree/row-spacing';

const COUPLE_SPACE_IN_MILLIMETERS = 5;
const DATE_SCALE = 0.7;
const FEWEST_RINGS = 5;
const FIRST_RING_BONUS = 3;
const FULL_TURN = Math.PI * 2;
const PLATE_SPACE_IN_MILLIMETERS = 5;
const nameSizes = [7.4, 7, 6.4, 6, 5.9] as const;
const USUAL_BAND_IN_MILLIMETERS = 21.2;
export const ringShape = { heart: 33, outside: 269 };

export function ringPlates(rootId: string): RingPlates {
  const ringCount = Math.max(FEWEST_RINGS, Math.max(...ancestorDepths(rootId).values()) + 1);
  const band = (ringShape.outside - ringShape.heart - FIRST_RING_BONUS) / (ringCount - 1);
  const { couples, repeats } = drawnCouples(rootId, band);
  const rows = couplesByRing(couples).map((row) => spacedRow(row, band));
  const middles = spacedRows(rows, springsOf(couples, repeats, band));
  const plates = couples.flatMap((couple) => {
    let start = (middles.get(couple.key) ?? 0) - coupleTurn(couple, band) / 2;
    return couple.members.map((member, index): RingPlate => {
      const end = start + member.width / middleRadius(couple.ring, band);
      const plate = {
        ...member,
        end,
        isFirst: index === 0,
        isLast: index === couple.members.length - 1,
        ring: couple.ring,
        start,
      };
      start = end;
      return plate;
    });
  });
  return { band, plates, ringCount, veins: veinsOf(couples, repeats, plates) };
}

export function ringStart(ring: number, band: number): number {
  return ring === 0 ? 0 : ringShape.heart + (ring - 1) * band + (ring > 1 ? FIRST_RING_BONUS : 0);
}

function couplesByRing(
  couples: ReadonlyArray<RingCouple>,
): ReadonlyArray<ReadonlyArray<RingCouple>> {
  const rows = new Map<number, RingCouple[]>();
  for (const couple of couples) {
    const row = rows.get(couple.ring) ?? [];
    row.push(couple);
    rows.set(couple.ring, row);
  }
  return [...rows.values()];
}

function coupleTurn({ members, ring }: RingCouple, band: number): number {
  let width = 0;
  for (const member of members) {
    width += member.width;
  }
  return width / middleRadius(ring, band);
}

function drawnCouples(rootId: string, band: number): DrawnCouples {
  const arrangement = ancestorCouples(rootId);
  const sides = ancestorSides(rootId);
  const couples: RingCouple[] = [];
  const repeats: RepeatedLink[] = [];
  const placed = new Set<string>();
  const visit = (childId: string, ring: number): void => {
    const people = arrangement.ordered(childId);
    const key = coupleKey(childId);
    if (people.length === 0) {
      return;
    } else if (placed.has(key)) {
      repeats.push({ childId, key });
      return;
    }
    placed.add(key);
    const members = people.map((id) => plateMember(id, ring, band, sides.get(id) ?? null));
    couples.push({ childId, key, members, ring });
    for (const id of people) {
      visit(id, ring + 1);
    }
  };
  visit(rootId, 1);
  return { couples: fittedCouples(couples, band), repeats };
}

function fittedCouples(
  couples: ReadonlyArray<RingCouple>,
  band: number,
): ReadonlyArray<RingCouple> {
  const turns = new Map<number, number>();
  for (const couple of couples) {
    const turn =
      coupleTurn(couple, band) + COUPLE_SPACE_IN_MILLIMETERS / middleRadius(couple.ring, band);
    turns.set(couple.ring, (turns.get(couple.ring) ?? 0) + turn);
  }
  return couples.map((couple) => {
    const fitting = Math.min(1, (FULL_TURN * 0.97) / (turns.get(couple.ring) ?? 1));
    return couple.ring === 1 || fitting === 1
      ? couple
      : {
          ...couple,
          members: couple.members.map((member) => ({
            ...member,
            size: member.size * fitting,
            width: member.width * fitting,
          })),
        };
  });
}

function middleRadius(ring: number, band: number): number {
  return ringStart(ring, band) + band * 0.4;
}

function offsetOf(couple: RingCouple, personId: string, band: number): number {
  let start = -coupleTurn(couple, band) / 2;
  for (const { id, width } of couple.members) {
    const turn = width / middleRadius(couple.ring, band);
    if (id === personId) {
      return start + turn / 2;
    }
    start += turn;
  }
  return 0;
}

function plateMember(id: string, ring: number, band: number, side: FamilySide | null): RingMember {
  const growth = Math.min(1.7, (band / USUAL_BAND_IN_MILLIMETERS) * 0.97);
  const size = (nameSizes[ring - 1] ?? 5.9) * growth;
  const style = { size, style: LetterStyle.REGULAR };
  const dates = posterDates(id);
  const { lines, width } = wrappedLines(posterName(id), style, {
    lineCount: 2,
    width: 24 * growth,
  });
  const written = Math.max(
    width,
    textWidth(dates, { size: size * DATE_SCALE, style: LetterStyle.ITALIC }),
  );
  const half = Math.PI * middleRadius(1, band);
  return {
    dates,
    id,
    lines,
    side,
    size: ring === 1 ? size * Math.min(1, (half - PLATE_SPACE_IN_MILLIMETERS) / written) : size,
    width: ring === 1 ? half : written + PLATE_SPACE_IN_MILLIMETERS,
  };
}

function spacedRow(couples: ReadonlyArray<RingCouple>, band: number): SpacedRow {
  const [first] = couples;
  const ring = first?.ring ?? 1;
  const gap = COUPLE_SPACE_IN_MILLIMETERS / middleRadius(ring, band);
  const items = couples.map((couple) => ({
    gap,
    key: couple.key,
    width: coupleTurn(couple, band),
  }));
  const [firstItem] = items;
  const closing = ((firstItem?.width ?? 0) + (items.at(-1)?.width ?? 0)) / 2 + gap;
  const slack = ring === 1 ? 0 : FULL_TURN - stackedLength(items) - closing;
  return { high: slack, isRound: ring > 1, items, low: 0 };
}

function springsOf(
  couples: ReadonlyArray<RingCouple>,
  repeats: ReadonlyArray<RepeatedLink>,
  band: number,
): ReadonlyArray<Spring> {
  const owners = new Map(
    couples.flatMap((couple) => couple.members.map(({ id }) => [id, couple] as const)),
  );
  return [couples, repeats].flat().flatMap(({ childId, key }) => {
    const owner = owners.get(childId);
    return owner == null
      ? []
      : [
          {
            from: key,
            fromOffset: 0,
            to: owner.key,
            toOffset: offsetOf(owner, childId, band),
            weight: owner.ring === 1 ? 3 : 1,
          },
        ];
  });
}

function veinsOf(
  couples: ReadonlyArray<RingCouple>,
  repeats: ReadonlyArray<RepeatedLink>,
  plates: ReadonlyArray<RingPlate>,
): ReadonlyArray<RingVein> {
  const platesById = new Map(plates.map((plate) => [plate.id, plate]));
  const members = new Map(couples.map((couple) => [couple.key, couple.members]));
  return [couples, repeats].flat().flatMap(({ childId, key }) => {
    const child = platesById.get(childId);
    const parents = (members.get(key) ?? []).flatMap(({ id }) => platesById.get(id) ?? []);
    const [first] = parents;
    if (child == null || first == null) {
      return [];
    }
    const isWeak = parents.some(({ id }) => isWeakLinkBetween(id, childId));
    const to = parents.length > 1 ? first.end : (first.start + first.end) / 2;
    return [{ from: (child.start + child.end) / 2, isWeak, ring: child.ring, to }];
  });
}

type CoupleMembers = { members: ReadonlyArray<RingMember>; ring: number };

type DrawnCouples = { couples: ReadonlyArray<RingCouple>; repeats: ReadonlyArray<RepeatedLink> };

type PlatePlace = { end: number; isFirst: boolean; isLast: boolean; ring: number; start: number };

type RepeatedLink = { childId: string; key: string };

type RingCouple = CoupleMembers & RepeatedLink;

type RingMember = {
  dates: string;
  id: string;
  lines: ReadonlyArray<string>;
  side: FamilySide | null;
  size: number;
  width: number;
};

export type RingPlate = PlatePlace & RingMember;

export type RingPlates = {
  band: number;
  plates: ReadonlyArray<RingPlate>;
  ringCount: number;
  veins: ReadonlyArray<RingVein>;
};

type RingVein = { from: number; isWeak: boolean; ring: number; to: number };
