import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ExportScreen } from '#source/client/export/export-screens';
import { startExport } from '#source/client/export/export-window';
import { setFamily } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import {
  exportOptionTexts,
  exportReportTexts,
  exportWindowTexts,
} from '#source/client/texts/export-window-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { drawOnFakeCanvases } from '#tests/client/support/drawn-canvases';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';

const FILE_ADDRESS = 'blob:tree';
const openDossier = vi.fn<PageActions['openDossier']>();
const openReport = vi.fn<PageActions['openReport']>();
const createAddress = vi.fn<typeof URL.createObjectURL>();

async function openExport(value?: string, family: Family = sceneFamily): Promise<void> {
  setFamily(family);
  viewState.rootId = family.startPersonId;
  await settled(() => pageAction('openExport')(value));
}

function option(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^${name}`, 'u') });
}

function writtenText(): Promise<string> {
  const file = createAddress.mock.calls.at(-1)?.at(0);
  expect.assert(file instanceof File);
  return file.text();
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  drawOnFakeCanvases();
  for (const mock of [createAddress, openDossier, openReport]) {
    mock.mockReset();
  }
  createAddress.mockReturnValue(FILE_ADDRESS);
  Object.assign(URL, { createObjectURL: createAddress, revokeObjectURL: vi.fn<() => void>() });
  await settled(startExport);
  registerPageActions({ openDossier, openReport });
});

afterEach(() => settled(() => closeWindow(WindowName.EXPORT)));

test('offers the ways to take the tree', async () => {
  await openExport();
  expect(screen.getByRole('dialog', { name: pageCopy.exportTree })).toBeVisible();
  expect(screen.queryByRole('button', { name: pageCopy.exportBack })).toBeNull();
  const texts = [
    Object.values(exportOptionTexts),
    Object.values(exportReportTexts),
    exportWindowTexts.dossier,
  ].flat();
  for (const { explanation, name } of texts) {
    expect(option(name)).toHaveTextContent(explanation);
    expect(option(name)).toBeEnabled();
  }
});

test('gives the tree as a file and goes back to the options', async () => {
  await openExport();
  await settled(() => option(exportOptionTexts.file.name).click());
  expect(openWindows().get(WindowName.EXPORT)).toBe(ExportScreen.FILE);
  const element = screen.getByRole('dialog', { name: exportOptionTexts.file.name });
  expect(element).toHaveTextContent(String(sceneFamily.people.length));
  const save = await screen.findByRole('link', { name: pageCopy.saveExport });
  expect(save).toHaveAttribute('href', FILE_ADDRESS);
  const name: unknown = expect.stringMatching(/^raizes-arvore-\d{4}-\d\d-\d\d\.ged$/u);
  expect(save).toHaveAttribute('download', name);
  await expect(writtenText()).resolves.toMatch(/^0 HEAD\r\n[^]*0 TRLR\r\n$/u);
  await settled(() => screen.getByRole('button', { name: pageCopy.exportBack }).click());
  expect(screen.getByRole('dialog', { name: pageCopy.exportTree })).toHaveFocus();
  expect(openWindows().get(WindowName.EXPORT)).toBe(ExportScreen.HOME);
});

test('opens the dossier of who the tree starts from', async () => {
  await openExport();
  await settled(() => option(exportWindowTexts.dossier.name).click());
  expect(openDossier).toHaveBeenCalledExactlyOnceWith(sceneFamily.startPersonId);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test.each(Object.values(ReportKind))('opens the %s report', async (kind) => {
  await openExport();
  await settled(() => option(exportReportTexts[kind].name).click());
  expect(openReport).toHaveBeenCalledExactlyOnceWith(kind);
  expect(openWindows().has(WindowName.EXPORT)).toBe(false);
});

test('shows a guest what is only for the family, closed', async () => {
  await openExport('', { ...sceneFamily, isGuest: true });
  for (const { name } of [
    exportOptionTexts.print,
    exportOptionTexts.file,
    exportWindowTexts.dossier,
  ]) {
    expect(option(name)).toBeDisabled();
    expect(option(name)).toHaveTextContent(exportWindowTexts.familyOnly);
  }
  expect(option(exportOptionTexts.image.name)).toBeEnabled();
});

test.each([ExportScreen.FILE, ExportScreen.PRINT])('gives a guest no %s', async (value) => {
  await openExport(value, { ...sceneFamily, isGuest: true });
  expect(openWindows().get(WindowName.EXPORT)).toBe(ExportScreen.HOME);
  expect(createAddress).not.toHaveBeenCalled();
});

test('shows the options for a screen that does not exist', async () => {
  await openExport('river');
  expect(openWindows().get(WindowName.EXPORT)).toBe(ExportScreen.HOME);
});

test('closes with Escape', async () => {
  await openExport();
  await settled(() => {
    fireEvent.keyDown(document.body, { key: 'Escape' });
  });
  expect(openWindows().has(WindowName.EXPORT)).toBe(false);
});

test('opens the picture from the end of the opening', async () => {
  await openExport();
  await settled(() => elementOf('opening-share', HTMLElement).click());
  expect(openWindows().get(WindowName.EXPORT)).toBe(ExportScreen.IMAGE);
});
