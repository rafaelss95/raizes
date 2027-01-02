import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { personOf, setFamily } from '#source/client/family/family-store';
import { startLevelChanges } from '#source/client/levels/level-changes-window';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { bothParents, familyAfter } from '#tests/support/level-change-family';
import { sceneFamily } from '#tests/support/scene-family';

const openPerson = vi.fn<(id: string) => void>();
const seeNews = vi.fn<(name: string) => void>();

beforeEach(async () => {
  vi.clearAllMocks();
  viewState.rootId = 'child';
  showScreenPage();
  showAddress('/');
  setFamily(sceneFamily);
  setBuiltFamily(sceneFamily, { entries: [] });
  await settled(startLevelChanges);
  registerPageActions({ openPerson, seeNews });
});

afterEach(() => settled(() => closeWindow(WindowName.LEVEL_CHANGES)));

test('lists each change by day and takes the visitor to the person', async () => {
  const family = familyAfter(bothParents);
  setFamily(family);
  setBuiltFamily(family, { entries: [] });
  await settled(() => pageAction('openLevelChanges')());
  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveTextContent('4 de março de 2026 1');
  expect(dialog).toHaveTextContent('Subiu. Pai e mãe: de Provável para Muito provável');
  expect(dialog).toHaveTextContent('As datas combinam.');
  expect(seeNews).toHaveBeenCalledExactlyOnceWith(WindowName.LEVEL_CHANGES);
  const name = new RegExp(personOf('father').name, 'u');
  await settled(() => screen.getByRole('button', { name }).click());
  expect(openPerson).toHaveBeenCalledWith('father');
  expect(openWindows().has(WindowName.LEVEL_CHANGES)).toBe(false);
});

test('says when nothing has changed yet', async () => {
  await settled(() => pageAction('openLevelChanges')());
  expect(screen.getByRole('dialog')).toHaveTextContent(levelMoveTexts.empty);
});
