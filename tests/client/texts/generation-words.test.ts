import { expect, test } from 'vitest';
import {
  ancestorWords,
  auntWords,
  descendantWords,
  nephewWords,
  withoutFamiliarNumber,
} from '#source/client/texts/generation-words';

test.each([
  { ancestor: 'Pai', descendant: 'Filha', level: 1 },
  { ancestor: 'Bisavô', descendant: 'Bisneta', level: 3 },
  { ancestor: 'Trisavô (3º)', descendant: 'Trineta (3ª)', level: 4 },
  { ancestor: 'Tetravô (4º)', descendant: 'Tetraneta (4ª)', level: 5 },
  { ancestor: 'Eneavô (9º)', descendant: 'Eneaneta (9ª)', level: 10 },
  { ancestor: 'Undecavô (11º)', descendant: 'Undecaneta (11ª)', level: 12 },
  { ancestor: 'Tridecavô (13º)', descendant: 'Tridecaneta (13ª)', level: 14 },
  { ancestor: 'Eneadecavô (19º)', descendant: 'Eneadecaneta (19ª)', level: 20 },
  { ancestor: '20º avô', descendant: '20ª neta', level: 21 },
])('names who is $level generations away', ({ ancestor, descendant, level }) => {
  expect(ancestorWords(level).masculine).toBe(ancestor);
  expect(descendantWords(level).feminine).toBe(descendant);
});

test.each([
  { aunt: 'Tia', level: 1, nephew: 'Sobrinho' },
  { aunt: 'Tia-avó', level: 2, nephew: 'Sobrinho-neto' },
  { aunt: 'Tia-tetravó (4ª)', level: 5, nephew: 'Sobrinho-tetraneto (4º)' },
])('names the sibling of who is $level generations away', ({ aunt, level, nephew }) => {
  expect(auntWords(level).feminine).toBe(aunt);
  expect(nephewWords(level).masculine).toBe(nephew);
});

test('drops the number of a name that people know', () => {
  expect(withoutFamiliarNumber('Decavós (10ºs)')).toBe('Decavós');
  expect(withoutFamiliarNumber('Undecavó (11ª)')).toBe('Undecavó (11ª)');
  expect(withoutFamiliarNumber('Avó')).toBe('Avó');
});
