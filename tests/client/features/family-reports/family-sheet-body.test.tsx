import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { coupleIn } from '#source/client/family/couples';
import { setFamily } from '#source/client/family/family-store';
import { FamilySheetBody } from '#source/client/features/family-reports/family-sheet-body';
import { sheetContents } from '#source/client/scenes/family-reports/sheet-contents';
import { familySheetTexts } from '#source/client/texts/family-reports-texts';
import { reportActions } from '#tests/support/report-actions';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

function showSheet(value: string, family = sceneFamily): void {
  setFamily(family);
  viewState.rootId = 'child';
  const couple = coupleIn(value);
  if (couple == null) {
    throw new TypeError(`The family has no couple ${value}.`);
  }
  render(<FamilySheetBody actions={reportActions} contents={sheetContents(couple)} />);
}

test('opens the people, the documents and the other sheets of a family sheet', () => {
  showSheet('grandfather,grandmother');
  screen.getByRole('button', { name: /Beto Lago/u }).click();
  expect(reportActions.onOpenPerson).toHaveBeenLastCalledWith('father');
  screen.getByRole('button', { name: /Sample book/u }).click();
  expect(reportActions.onOpenDocument).toHaveBeenLastCalledWith(sampleDocument.id);
});

test('opens the sheet of the parents of a couple', () => {
  showSheet('father,mother');
  screen.getAllByRole('button', { name: familySheetTexts.parentsSheet }).at(0)?.click();
  expect(reportActions.onOpenSheet).toHaveBeenLastCalledWith('grandfather,grandmother');
});

test('says when a couple has no document', () => {
  showSheet('father,mother', { ...sceneFamily, documents: [] });
  expect(screen.getByText(familySheetTexts.undocumented)).toBeVisible();
});
