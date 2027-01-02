import { screen } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { isMenuOpen } from '#source/client/context-menu/menu-store';
import { PersonAction } from '#source/client/context-menu/person-action';
import { startContextMenu } from '#source/client/context-menu/start-context-menu';
import { setFamily } from '#source/client/family/family-store';
import { actionText } from '#source/client/texts/context-menu-texts';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { sceneFamily } from '#tests/support/scene-family';

const point = placeAt(1, 1);

beforeAll(() => {
  const place = document.createElement('div');
  place.dataset.element = 'context-menu';
  document.body.append(place);
  setFamily(sceneFamily);
  viewState.rootId = 'child';
  startContextMenu();
});

test('opens the actions of the tree and of the sheet, and closes', async () => {
  pageAction('openContextMenu')('father', point);
  await expect(screen.findByRole('menu', { name: 'Beto Lago' })).resolves.toBeInTheDocument();
  pageAction('closeContextMenu')();
  expect(isMenuOpen()).toBe(false);
  pageAction('openPersonMenu')('mother', point);
  await expect(screen.findByRole('menu', { name: 'Clara do Bosque' })).resolves.toBeInTheDocument();
  const familySheet = actionText(PersonAction.FAMILY_SHEET, 'Clara');
  expect(screen.getByRole('menuitem', { name: familySheet })).toBeInTheDocument();
  dispatchEvent(new Event('resize'));
  expect(isMenuOpen()).toBe(false);
});
