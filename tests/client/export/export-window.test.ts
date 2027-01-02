import { expect, test, vi } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { chooseMenuItem } from '#source/client/controls/menu-items';
import { ExportScreen } from '#source/client/export/export-screens';
import { exportOptionTexts, exportWindowTexts } from '#source/client/texts/export-window-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlOf,
  controlsLike,
  press,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue, holderLike } from '#tests/client/scenes/fakes/element-look';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { sceneFamily } from '#tests/support/scene-family';

const guestFamily = { ...sceneFamily, isGuest: true };
const screens = ['export-home', 'share-body', 'print-body', 'export-file'];

function shownScreens(): ReadonlyArray<string> {
  return screens.filter((name) => !controlOf(name).hidden);
}

function textOf([callValues]: ReadonlyArray<ReadonlyArray<unknown>>): Promise<string> {
  const [file] = callValues ?? [];
  return file instanceof File ? file.text() : Promise.resolve('');
}

test('offers the ways to take the tree from the menu', () => {
  openWholePage();
  chooseMenuItem('export');
  expect(controlOf('export-modal').hidden).toBe(false);
  expect(shownScreens()).toStrictEqual(['export-home']);
  expect(controlOf('export-back').hidden).toBe(true);
  for (const { name } of Object.values(exportOptionTexts)) {
    expect(controlOf('export-home').innerHTML).toContain(name);
  }
});

test('gives the tree as a file and goes back to the options', async () => {
  openWholePage();
  const createAddress = vi.spyOn(URL, 'createObjectURL');
  pageAction('openExport')();
  press({ data: { screen: 'file' } });
  expect(shownScreens()).toStrictEqual(['export-file']);
  expect(controlOf('export-title').textContent).toBe(exportOptionTexts.file.name);
  expect(controlOf('export-contents').textContent).toContain(String(sceneFamily.people.length));
  const name: unknown = expect.stringMatching(/^raizes-arvore-\d{4}-\d\d-\d\d\.ged$/u);
  expect(controlOf('export-save')).toHaveProperty('download', name);
  await expect(textOf(createAddress.mock.calls)).resolves.toMatch(/^0 HEAD\r\n[^]*0 TRLR\r\n$/u);
  controlOf('export-back').click();
  expect(shownScreens()).toStrictEqual(['export-home']);
  expect(controlOf('export-title').textContent).toBe(pageCopy.exportTree);
});

test('opens the dossier of who the tree starts from', async () => {
  openWholePage();
  pageAction('openExport')();
  press({ data: { dossier: anyValue } });
  expect(controlOf('export-modal').hidden).toBe(true);
  await vi.dynamicImportSettled();
  expect(controlOf('dossier-choices').innerHTML).not.toBe('');
});

test('shows a guest what is only for the family, closed', () => {
  openWholePage({ family: guestFamily });
  pageAction('openExport')();
  expect(controlOf('export-home').textContent).toContain(exportWindowTexts.familyOnly);
  const closed = controlsLike({ attributes: { disabled: anyValue }, data: { screen: anyValue } });
  expect(closed.map(({ dataset }) => dataset.screen)).toStrictEqual(['print', 'file']);
});

test.each([ExportScreen.FILE, ExportScreen.PRINT])('gives a guest no %s', (screen) => {
  openWholePage({ family: guestFamily });
  const createAddress = vi.spyOn(URL, 'createObjectURL');
  pageAction('openExport')(screen);
  expect(shownScreens()).toStrictEqual(['export-home']);
  expect(createAddress).not.toHaveBeenCalled();
});

test('closes with Escape and keeps the keyboard inside', () => {
  openWholePage();
  pressPageKey('Tab');
  pageAction('openExport')();
  pressPageKey('Tab');
  expect(holderLike({ data: { element: 'export-modal' } }, FakeElement.focused)).not.toBeNull();
  pressPageKey('Enter');
  expect(controlOf('export-modal').hidden).toBe(false);
  pressPageKey('Escape');
  expect(controlOf('export-modal').hidden).toBe(true);
});
