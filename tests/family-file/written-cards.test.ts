import { expect, test } from 'vitest';
import { Proof } from '#source/client/family/family-types';
import { birthCard, deathCard } from '#source/family-file/written-cards';
import { storedPerson } from '#tests/support/stored-family';

test.each([
  ['30/03/1995, Porto (certidão)', 'n. 30/03/1995'],
  ['Por volta de 1940, natural de Porto (5 anos em 1945)', 'n. ~1940'],
  ['Por volta de março de 1897, natural de Porto', 'n. ~1897'],
  ['Por volta do Natal', ''],
  ['Aniversário em 19/12', 'n. 19/12'],
  ['Aniversário em dezembro', ''],
  ['1907 (tinha três dias)', 'n. 1907'],
  ['março/1950, Porto', 'n. 1950'],
  ['Natural de Porto (casamento de 1863)', ''],
  ['', ''],
])('writes the birth "%s" on the card as "%s"', (birth, card) => {
  expect(birthCard(storedPerson('one', { birth }))).toBe(card);
});

test.each([
  ['Julho de 2026 (nota)', Proof.DOCUMENT, '07/2026'],
  ['Antes de 12/07/1799 (carta)', Proof.DOCUMENT, ''],
  ['06/03/1961, Porto', Proof.PROBABLE, '1961'],
  ['14/03/2014', Proof.INDEXED, '2014'],
  ['14/03/2014', Proof.ORIGINAL, '14/03/2014'],
])('writes the death "%s" with the proof %s on the card as "%s"', (death, deathProof, card) => {
  expect(deathCard(storedPerson('one', { death, deathProof }))).toBe(card);
});

test('leaves the card empty without a birth or a death', () => {
  expect([birthCard(storedPerson('one')), deathCard(storedPerson('one'))]).toStrictEqual(['', '']);
});
