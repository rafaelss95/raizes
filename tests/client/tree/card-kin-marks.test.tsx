import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { Filiation } from '#source/client/family/document-record';
import { personOf, setFamily } from '#source/client/family/family-store';
import { FiliationState } from '#source/client/family/filiation';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import { filiationTexts } from '#source/client/texts/filiation-texts';
import { CardKinMarks, spokenKinMarks } from '#source/client/tree/card-kin-marks';
import { familyWith } from '#tests/support/linked-family';
import { familyOfCousins } from '#tests/support/shared-ancestors';

test('marks the ancestor where two lines meet', () => {
  setFamily(familyOfCousins());
  viewState.rootId = 'child';
  const { rerender } = render(<CardKinMarks person={personOf('elder')} />);
  expect(screen.getByTestId('repeated-badge')).toHaveTextContent(ancestorNumberTexts.badge(2));
  expect(spokenKinMarks(personOf('elder'))).toStrictEqual([ancestorNumberTexts.spokenLines(2)]);
  rerender(<CardKinMarks person={personOf('father')} />);
  expect(screen.queryByTestId('repeated-badge')).toBeNull();
  expect(screen.queryByTestId('filiation-mark')).toBeNull();
  expect(spokenKinMarks(personOf('father'))).toStrictEqual([]);
});

test('marks a natural child', () => {
  const filiations = [{ paper: 'batismo de 1900', told: Filiation.NATURAL }];
  setFamily(familyWith({ father: { filiations } }));
  viewState.rootId = 'child';
  render(<CardKinMarks person={personOf('father')} />);
  expect(screen.getByTestId('filiation-mark')).toHaveAttribute('data-filiation', 'natural');
  expect(spokenKinMarks(personOf('father'))).toStrictEqual([
    filiationTexts.spoken[FiliationState.NATURAL],
  ]);
});
