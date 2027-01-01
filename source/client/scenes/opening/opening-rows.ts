import type { PlacedPerson } from '#source/client/scenes/opening/opening-placement';
import type { LimbChild, NameNeighbor } from '#source/client/scenes/opening/opening-types';
import { widthInLetters } from '#source/client/page/text-width';
import { shortName } from '#source/client/scenes/opening/opening-placement';

export function openingRows(
  people: ReadonlyArray<PlacedPerson>,
  points: ReadonlyArray<LimbChild>,
): ReadonlyArray<RowPlace> {
  const nameWidths = people.map(({ id }) => widthInLetters(shortName(id)));
  const rows = new Map<number, number[]>();
  const places = points.map(({ level }, index) => {
    const row = rows.get(level) ?? [];
    rows.set(level, row);
    return row.push(index) - 1;
  });
  return points.map(({ level, x }, index) => {
    const row = rows.get(level) ?? [];
    const before = places[index] ?? 0;
    const neighbors = [row[before - 1], row[before + 1]].flatMap((other) =>
      other == null
        ? []
        : [
            {
              distance: Math.abs(Number(points[other]?.x) - x),
              nameWidth: (Number(nameWidths[other]) + Number(nameWidths[index])) / 2,
            },
          ],
    );
    return { before, count: row.length, neighbors };
  });
}

type RowPlace = { before: number; count: number; neighbors: ReadonlyArray<NameNeighbor> };
