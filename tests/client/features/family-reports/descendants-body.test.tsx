import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { DescendantsBody } from '#source/client/features/family-reports/descendants-body';
import { descendantsReport } from '#source/client/scenes/family-reports/descendants-report';
import { familySheetTexts } from '#source/client/texts/family-reports-texts';
import { reportActions } from '#tests/support/report-actions';
import { sceneFamily } from '#tests/support/scene-family';

test('opens a person and the sheet of a couple from the descendants', () => {
  setFamily(sceneFamily);
  viewState.rootId = 'child';
  render(<DescendantsBody actions={reportActions} report={descendantsReport(['grandfather'])} />);
  screen.getByRole('button', { name: /Caio Vale Lago/u }).click();
  expect(reportActions.onOpenPerson).toHaveBeenLastCalledWith('half');
  screen.getAllByRole('button', { name: familySheetTexts.viewSheet }).at(0)?.click();
  expect(reportActions.onOpenSheet).toHaveBeenLastCalledWith('grandfather,grandmother');
});
