import { expect, test } from 'vitest';
import type { Place } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { placesLike } from '#source/client/tree-changes/known-places';
import { sampleFamily } from '#tests/support/sample-family';

const SHOWN_COUNT = 20;

function place(name: string, state?: string): Place {
  return { fromText: '', inText: '', name, position: [0, 0], ...(state != null && { state }) };
}

function setPlaces(names: ReadonlyArray<Place>): void {
  setFamily({
    ...sampleFamily,
    places: Object.fromEntries(names.map((known) => [known.name, known])),
  });
}

test('offers the places only after a letter, whatever the accent', () => {
  setPlaces([place('São Lago', 'SP'), place('Porto'), place('Monte')]);
  expect(placesLike(' ')).toStrictEqual([]);
  expect(placesLike('sao la')).toStrictEqual(['São Lago/SP']);
  expect(placesLike('o')).toStrictEqual(['Monte', 'Porto', 'São Lago/SP']);
});

test('offers few places at a time', () => {
  setPlaces(Array.from({ length: 50 }, (_town, index) => place(`Vila ${String(index)}`)));
  expect(placesLike('vila')).toHaveLength(SHOWN_COUNT);
});
