import { expect, test } from 'vitest';
import { cityText, placeText } from '#source/client/texts/region-texts';

test('writes the state or the country in full', () => {
  expect(placeText('em Vila', 'MG')).toBe('em Vila, em Minas Gerais,');
  expect(placeText('em Vila', 'Longe')).toBe('em Vila (Longe)');
  expect(placeText('em Vila', '')).toBe('em Vila');
});

test('tells a city from the state of the same name', () => {
  expect(cityText('de Alagoas', 'Alagoas', 'AL')).toBe('da cidade de Alagoas');
  expect(cityText('do Acre', 'Acre', 'AC')).toBe('da cidade do Acre');
  expect(cityText('em Vila', 'Vila', 'AC')).toBe('em Vila');
});
