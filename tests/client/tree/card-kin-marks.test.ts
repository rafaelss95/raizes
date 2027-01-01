import { expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { Filiation } from '#source/client/family/document-record';
import { personOf, setFamily } from '#source/client/family/family-store';
import { FiliationState } from '#source/client/family/filiation';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import { filiationTexts } from '#source/client/texts/filiation-texts';
import { cardKinMarksHtml, spokenKinMarks } from '#source/client/tree/card-kin-marks';
import { familyWith } from '#tests/support/linked-family';
import { familyOfCousins } from '#tests/support/shared-ancestors';

test('marks the ancestor where two lines meet', () => {
  setFamily(familyOfCousins());
  viewState.rootId = 'child';
  expect(cardKinMarksHtml(personOf('elder'))).toContain(`>${ancestorNumberTexts.badge(2)}<`);
  expect(spokenKinMarks(personOf('elder'))).toStrictEqual([ancestorNumberTexts.spokenLines(2)]);
  expect(cardKinMarksHtml(personOf('father'))).toBe('');
  expect(spokenKinMarks(personOf('father'))).toStrictEqual([]);
});

test('marks a natural child', () => {
  const filiations = [{ paper: 'batismo de 1900', told: Filiation.NATURAL }];
  setFamily(familyWith({ father: { filiations } }));
  viewState.rootId = 'child';
  expect(cardKinMarksHtml(personOf('father'))).toContain('data-filiation="natural"');
  expect(spokenKinMarks(personOf('father'))).toStrictEqual([
    filiationTexts.spoken[FiliationState.NATURAL],
  ]);
});
