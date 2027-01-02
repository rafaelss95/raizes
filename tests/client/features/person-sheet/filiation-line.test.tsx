import { beforeEach, expect, test } from 'vitest';
import type { ToldFiliation } from '#source/client/family/document-record';
import { viewState } from '#source/client/app/view-state';
import { Filiation } from '#source/client/family/document-record';
import { setFamily } from '#source/client/family/family-store';
import { filiationTexts } from '#source/client/texts/filiation-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { lineWith, showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { buttonsNamed } from '#tests/client/windows/served-screen';
import { familyWith } from '#tests/support/linked-family';

const baptism = { paper: 'batismo de 1900', told: Filiation.NATURAL };
const marriage = { paper: 'casamento de 1927', told: Filiation.LEGITIMATE };
const { heading } = filiationTexts;

function lineFor(filiations: ReadonlyArray<ToldFiliation>): string | undefined {
  setFamily(familyWith({ grandmother: { filiations, isDeceased: true } }));
  showSheet('grandmother');
  return lineWith(heading);
}

beforeEach(() => {
  viewState.rootId = 'child';
});

test('stays quiet without a paper that says it', () => {
  expect(lineFor([])).toBeUndefined();
  expect(lineFor([marriage])).toBeUndefined();
});

test('tells the word of the paper, for a woman, with a help button', () => {
  expect(lineFor([baptism])).toBe(`${heading}?|Filha naturalBatismo de 1900`);
  expect(buttonsNamed(panelCopy.helpWith(heading))).toHaveLength(1);
});

test('shows both papers when they disagree', () => {
  expect(lineFor([baptism, marriage])).toContain('Filha natural');
  expect(lineWith(heading)).toContain('Filha legítima');
});
