import { beforeEach, expect, test } from 'vitest';
import type { ToldFiliation } from '#source/client/family/family-types';
import { Filiation } from '#source/client/family/document-record';
import { personOf, setFamily } from '#source/client/family/family-store';
import { filiationLines } from '#source/client/panel/filiation-lines';
import { familyWith } from '#tests/support/linked-family';

const baptism = { paper: 'batismo de 1900', told: Filiation.NATURAL };
const marriage = { paper: 'casamento de 1927', told: Filiation.LEGITIMATE };

function linesOf(filiations: ReadonlyArray<ToldFiliation>): string {
  setFamily(familyWith({ grandmother: { filiations, isDeceased: true } }));
  return filiationLines(personOf('grandmother')).join('');
}

beforeEach(() => {
  setFamily(familyWith({}));
});

test('stays quiet without a paper that says it', () => {
  expect(linesOf([])).toBe('');
  expect(linesOf([marriage])).toBe('');
});

test('tells the word of the paper, for a woman, with a help button', () => {
  const html = linesOf([baptism]);
  expect(html).toContain('Filha natural');
  expect(html).toContain('Batismo de 1900');
  expect(html).toContain('data-tooltip="filiation"');
});

test('shows both papers when they disagree', () => {
  const html = linesOf([baptism, marriage]);
  expect(html).toContain('Filha natural');
  expect(html).toContain('Filha legítima');
});
