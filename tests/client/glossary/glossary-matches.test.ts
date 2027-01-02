import { expect, test } from 'vitest';
import { glossaryEntries } from '#source/client/glossary/glossary-entries';
import { glossaryMatches } from '#source/client/glossary/glossary-matches';

test.each([
  { found: ['alferes: Alferes'], text: 'O Alferes chegou.' },
  { found: ['alferes: Alf.s'], text: 'O Alf.s chegou.' },
  { found: [], text: 'Vm ce' },
  { found: ['suplicante: Supplicante'], text: 'diz o Supplicante' },
  { found: ['cumpra-se: Cumpra-se'], text: 'Cumpra-se como nele se contém' },
  { found: ['filho-legitimo: filho\nlegitimo'], text: 'filho\nlegitimo' },
  { found: [], text: 'filho. Legitimo' },
  { found: ['vigario-da-vara: Vigario da Vara'], text: 'o Vigario da Vara' },
  { found: ['vigario: Vigario'], text: 'o Vigario da vila' },
  { found: ['reis: mil réis', 'reis: réis'], text: 'dois mil réis e vinte réis' },
  { found: [], text: 'Casa dos Reis, no Rio Pardo, na terça-feira' },
  { found: [], text: '' },
])('finds $found in "$text"', ({ found, text }) => {
  const matches = glossaryMatches(text);
  expect(
    matches.map(({ end, entry, start }) => `${entry.id}: ${text.slice(start, end)}`),
  ).toStrictEqual(found);
});

test('gives each word its own id, in order', () => {
  const ids = glossaryEntries.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toStrictEqual(ids.toSorted((one, other) => one.localeCompare(other)));
});

test('finds every word of the list by its own name', () => {
  const missing = glossaryEntries.filter(({ forms, id, word }) => {
    const found = glossaryMatches([word, ...forms].join('; '));
    return !found.some(({ entry }) => entry.id === id);
  });
  expect(missing).toStrictEqual([]);
});
