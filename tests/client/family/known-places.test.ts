import { expect, test } from 'vitest';
import { knownPlace } from '#source/client/family/known-places';
import { sceneFamily } from '#tests/support/scene-family';

const places = {
  ...sceneFamily.places,
  springs: { fromText: '', inText: '', name: 'Fontes do Vale', position: [0, 0], state: 'Praia' },
} as const;

test.each([
  { detail: '', placeId: 'harbor', text: 'Porto, Brasil' },
  { detail: 'Rua Um', placeId: 'valley', text: 'Rua Um, Vale, Praia, Brasil' },
  { detail: 'Rua do Porto', placeId: 'valley', text: 'Rua do Porto, Vale, Praia, Brasil' },
  { detail: 'Igreja do Vale', placeId: 'valley', text: 'Igreja do Vale, Praia, Brasil' },
  { detail: '', placeId: 'springs', text: 'Fontes do Vale, Praia, Brasil' },
  {
    detail: 'Capela das Fontes do Vale',
    placeId: 'springs',
    text: 'Capela das Fontes do Vale, Praia',
  },
  { detail: '', placeId: 'shore', text: 'Praia, Brasil' },
])('finds $placeId in $text', ({ detail, placeId, text }) =>
  expect(knownPlace(places, text)).toStrictEqual({ detail, placeId }),
);

test.each(['Serra, Brasil', 'Vale, Brasil', ''])('finds no place in "%s"', (text) =>
  expect(knownPlace(sceneFamily.places, text)).toBeNull(),
);

test('reads each place once, and again when the places of the family change', () => {
  const text = 'Porto, Brasil';
  expect(knownPlace(places, text)).toBe(knownPlace(places, text));
  expect(knownPlace({}, text)).toBeNull();
});
