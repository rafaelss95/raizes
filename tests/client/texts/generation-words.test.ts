import { expect, test } from 'vitest';
import {
  ancestorWords,
  auntWords,
  descendantWords,
  nephewWords,
} from '#source/client/texts/generation-words';
import { kinshipTitle } from '#source/client/texts/kinship-words';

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
  expect(kinshipTitle(ancestorWords(level).masculine)).toBe(ancestor);
  expect(kinshipTitle(descendantWords(level).feminine)).toBe(descendant);
});

test.each([
  { aunt: 'Tia', level: 1, nephew: 'Sobrinho' },
  { aunt: 'Tia-avó', level: 2, nephew: 'Sobrinho-neto' },
  { aunt: 'Tia-tetravó (4ª)', level: 5, nephew: 'Sobrinho-tetraneto (4º)' },
])('names the sibling of who is $level generations away', ({ aunt, level, nephew }) => {
  expect(kinshipTitle(auntWords(level).feminine)).toBe(aunt);
  expect(kinshipTitle(nephewWords(level).masculine)).toBe(nephew);
});
