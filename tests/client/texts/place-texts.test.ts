import { expect, test } from 'vitest';
import { probablePlaceText, shortPlaceText } from '#source/client/texts/place-texts';

const LAKE = 'Vila do Lago, SP, Brasil';
const PORT = 'Porto Novo, Coimbra, Portugal';

test.each([
  [LAKE, 'Vila do Lago/SP'],
  [`Cemitério do Bosque, ${LAKE}`, 'Cemitério do Bosque, Vila do Lago/SP'],
  ['Bahia, Brasil', 'Bahia, Brasil'],
  [PORT, PORT],
])('shortens the place %s', (place, text) => {
  expect(shortPlaceText(place)).toBe(text);
});

test('marks a place that is only probable', () => {
  expect(probablePlaceText('Vila do Lago/SP')).toBe('Vila do Lago/SP (provável)');
});
