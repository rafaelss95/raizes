import { expect, test } from 'vitest';
import type { StoredPerson } from '#source/family-file/stored-family';
import { LifeFact } from '#source/client/family/family-types';
import { withWrittenPlaces } from '#source/family-file/written-places';
import { storedPerson } from '#tests/support/stored-family';

const at = { position: [0, 0] as const };
const known = {
  island: { ...at, name: 'Ilha da Garça' },
  lake: { ...at, name: 'Lago', state: 'SP' },
  port: { ...at, name: 'Porto' },
};

function placesOf(changes: Partial<StoredPerson>): ReadonlyArray<readonly [unknown, string]> {
  const { places = [] } = withWrittenPlaces(storedPerson('ana', changes), known);
  return places.map(({ fact, place }) => [fact, place]);
}

test.each([
  ['12/03/1734, Lago/SP', 'Lago, SP, Brasil'],
  ['1751, Lago/SP (com 73 anos)', 'Lago, SP, Brasil'],
  ['Por volta de 1596, em Lago/SP', 'Lago, SP, Brasil'],
  ['15/10/1691, Igreja Velha, Lago/SP', 'Lago, SP, Brasil'],
  ['1774, Lagoa Velha, hoje Lago/SP', 'Lago, SP, Brasil'],
  ['04/05/1611, Ribeira, Porto, Portugal', 'Ribeira, Porto, Portugal'],
  ['Natural da ilha da Garça, Portugal', 'Ilha da Garça, Portugal'],
  ['Do Porto, Portugal', 'Porto, Portugal'],
])('takes the place of the fact %s', (birth, place) =>
  expect(placesOf({ birth })).toStrictEqual([[LifeFact.BIRTH, place]]),
);

test.each([
  '1777',
  '1777, com inventário em Lago/SP',
  '1667, perto de Lago/SP',
  '1777 (registro de Lago/SP)',
  '1777, Serra/SP',
])('takes no place from the fact %s', (death) => expect(placesOf({ death })).toStrictEqual([]));

test('keeps the place that the family data writes', () => {
  const places = [{ fact: LifeFact.BAPTISM, label: 'Batismo', place: 'Lago, SP, Brasil' }];
  expect(
    placesOf({ baptism: '1740, Porto, Portugal', marriage: '1760, Lago/SP', places }),
  ).toStrictEqual([
    [LifeFact.BAPTISM, 'Lago, SP, Brasil'],
    [LifeFact.MARRIAGE, 'Lago, SP, Brasil'],
  ]);
});
