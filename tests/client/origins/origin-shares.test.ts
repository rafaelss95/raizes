import { expect, test } from 'vitest';
import type { OriginPlace } from '#source/client/family/ancestor-origins';
import { UNKNOWN_KEY } from '#source/client/family/ancestor-origins';
import {
  CIRCLE_LENGTH,
  OriginColor,
  originArcs,
  originLegend,
  peopleGroups,
  regionDetail,
} from '#source/client/origins/origin-shares';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';

const HALF = 0.5;
const QUARTER = 0.25;
const nobody = { key: UNKNOWN_KEY, name: '', path: [], people: [], places: [], share: 0 };
const brazil = {
  ...nobody,
  key: 'brasil',
  name: 'Brasil',
  path: ['Brasil'],
  places: [
    { ...nobody, key: 'brasil,norte', name: 'Norte', share: QUARTER },
    { ...nobody, key: 'brasil,sul', name: 'Sul', share: QUARTER },
  ],
  share: HALF,
};

function placesNamed(names: ReadonlyArray<string>): OriginPlace {
  return { ...nobody, places: names.map((name) => ({ ...nobody, name })) };
}

test('draws an arc for each region and leaves a gap between arcs', () => {
  const unknown = { ...nobody, share: HALF };
  const arcs = originArcs({ countries: [brazil], reserved: nobody, unknown });
  expect(arcs.map(({ color, start }) => [color, start])).toStrictEqual([
    [OriginColor.BRAZIL, 0],
    [OriginColor.BRAZIL, QUARTER * CIRCLE_LENGTH],
    [OriginColor.UNKNOWN, HALF * CIRCLE_LENGTH],
  ]);
  const [first] = arcs;
  expect(first?.length).toBeLessThan(QUARTER * CIRCLE_LENGTH);
  const whole = { ...nobody, share: 1 };
  expect(originArcs({ countries: [], reserved: nobody, unknown: whole })).toStrictEqual([
    { color: OriginColor.UNKNOWN, length: CIRCLE_LENGTH, start: 0 },
  ]);
});

test('leaves out of the legend what has no share', () => {
  const reserved = { ...nobody, share: HALF };
  expect(originLegend({ countries: [brazil], reserved, unknown: nobody })).toStrictEqual([
    { color: OriginColor.BRAZIL, name: 'Brasil', share: HALF },
    { color: OriginColor.RESERVED, name: ancestorOriginTexts.reserved, share: HALF },
  ]);
});

test('names two places of a region and counts the others', () => {
  expect(regionDetail(placesNamed([]))).toBe('');
  expect(regionDetail(placesNamed(['Areia', 'Natal']))).toBe('Areia, Natal');
  expect(regionDetail(placesNamed(['Areia', 'Natal', 'Recife']))).toBe(
    `Areia, Natal ${ancestorOriginTexts.morePlaces(1)}`,
  );
});

test('puts who has only the country in a group of their own', () => {
  expect(peopleGroups(brazil).map(({ title }) => title)).toStrictEqual([
    'Norte',
    'Sul',
    ancestorOriginTexts.unknownPart,
  ]);
  expect(peopleGroups(nobody).map(({ title }) => title)).toStrictEqual([null]);
});
