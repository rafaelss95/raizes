import { expect, test } from 'vitest';
import { agedText, recordedTexts } from '#source/client/texts/recorded-texts';

const { house, life } = recordedTexts;
const MANY_COUNT = 2;
const counts = [1, MANY_COUNT] as const;

test('counts the people of the house year by year', () => {
  expect(house.counted([])).toBe('');
  expect(house.counted([{ count: 1, year: '1800' }])).toBe('Uma pessoa em 1800');
  const years = [
    { count: 3, year: '1800' },
    { count: 2, year: '1810' },
  ];
  expect(house.counted(years)).toBe('3 pessoas em 1800 e 2 em 1810');
});

test('agrees with one person and with many', () => {
  expect(counts.map((count) => house.fromAfrica('Ana', count))).toStrictEqual([
    'Veio da África Ana.',
    'Vieram da África Ana.',
  ]);
  expect(counts.map((count) => house.fromBrazil('Ana', count))).toStrictEqual([
    'Nasceu no Brasil Ana.',
    'Nasceram no Brasil Ana.',
  ]);
  expect(counts.map((count) => house.fromUnknown('Ana', count))).toStrictEqual([
    'O papel não diz onde nasceu Ana.',
    'O papel não diz onde nasceram Ana.',
  ]);
  expect(counts.map((count) => house.start('1800', count))).toStrictEqual([
    'Em 1800 aparece uma pessoa.',
    'Em 1800 aparecem 2 pessoas.',
  ]);
  expect(counts.map((count) => house.named('1800', 'Ana', count))).toStrictEqual([
    'Em 1800, o nome escrito é Ana.',
    'Em 1800, os nomes escritos são Ana.',
  ]);
});

test('agrees with the gender of the name', () => {
  expect(['Ana', 'Gil'].map((name) => house.another(name))).toStrictEqual([
    'outra Ana',
    'outro Gil',
  ]);
  expect([true, false].map((isDaughter) => life.relation(isDaughter, 'Gil'))).toStrictEqual([
    'filha de Gil',
    'filho de Gil',
  ]);
});

test('writes the word for years only in the first age', () => {
  expect(agedText([])).toBe('');
  expect(
    agedText([
      { age: '30 anos', names: 'Ana' },
      { age: '20 anos', names: 'Gil' },
      { age: '', names: 'Rui' },
    ]),
  ).toBe('Ana, de 30 anos, Gil, de 20, e Rui');
});
