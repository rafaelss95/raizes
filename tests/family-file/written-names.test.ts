import { expect, test } from 'vitest';
import { nameReaderOf } from '#source/family-file/written-names';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const names = ['Francisca Vale', 'Francisco Vale', 'José Carvalho', 'João Lago', 'Luzia', 'Celio'];
const reader = nameReaderOf(
  storedFamilyWith({ people: names.map((name) => storedPerson(name, { name })) }),
);

test.each([
  ['Fran.co', 'Francisco'],
  ['Fran.ca', 'Francisca'],
  ['Francysca', 'Francisca'],
  ['Joze de Carv.o', 'José de Carvalho'],
  ['Joaõ', 'João'],
  ['Joam', 'João'],
  ['Selio', 'Celio'],
  ['Luiza', 'Luiza'],
  ['X.er', 'X.er'],
])('reads the name written as "%s"', (written, name) => {
  expect(reader.read(written)).toBe(name);
});

test('gives the same key to two writings of a name', () => {
  expect(reader.keyOf('Joze')).toBe(reader.keyOf('José'));
  expect(reader.keyOf('Fran.co')).not.toBe(reader.keyOf('Fran.ca'));
});
