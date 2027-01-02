import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { openingConfirmations } from '#source/client/controls/confirmation-filter';
import { ExportScreen } from '#source/client/export/export-screens';
import { startExport } from '#source/client/export/export-window';
import { setFamily } from '#source/client/family/family-store';
import { printFile, stopPrinting } from '#source/client/scenes/print-tree/print-file';
import { PaperSize, PrintModel } from '#source/client/scenes/print-tree/print-types';
import { modelText, paperName, printTexts } from '#source/client/texts/print-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { drawOnFakeCanvases } from '#tests/client/support/drawn-canvases';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { crowdedFamily } from '#tests/support/crowded-family';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

vi.mock(import('#source/client/scenes/print-tree/print-file'), () => ({
  printFile: vi.fn<typeof printFile>(),
  stopPrinting: vi.fn<typeof stopPrinting>(),
}));

const DEEP_LEVEL_COUNT = 20;
const LEVEL_COUNT = 12;
const waiting = { timeout: 5000 };
const canvases = { actions: drawOnFakeCanvases() };
const createAddress = vi.fn<typeof URL.createObjectURL>();
const revokeAddress = vi.fn<typeof URL.revokeObjectURL>();
const showNotice = vi.fn<PageActions['showNotice']>();

function familyExplanation(): string {
  return `${modelText(PrintModel.FAMILY).explanation} ${printTexts.onlyShown}`;
}

function modelButton(model: PrintModel): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^${modelText(model).name}`, 'u') });
}

async function openPrint(family: Family = sceneFamily): Promise<void> {
  setFamily({ ...family });
  viewState.confirmations = openingConfirmations;
  viewState.rootId = family.startPersonId;
  await settled(() => pageAction('openExport')(ExportScreen.PRINT));
  await treesDrawn();
}

async function press(element: HTMLElement): Promise<void> {
  await settled(() => element.click());
}

async function treesDrawn(): Promise<void> {
  await vi.waitFor(() => {
    for (const model of Object.values(PrintModel)) {
      expect(modelButton(model)).toHaveTextContent(/\d/u);
    }
  }, waiting);
}

async function savedName(): Promise<string> {
  const save = await screen.findByRole('link', { name: printTexts.save }, waiting);
  return save.getAttribute('download') ?? '';
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  canvases.actions = drawOnFakeCanvases();
  for (const mock of [createAddress, revokeAddress, showNotice]) {
    mock.mockReset();
  }
  createAddress.mockReturnValue('blob:sheet');
  Object.assign(URL, { createObjectURL: createAddress, revokeObjectURL: revokeAddress });
  Object.assign(Element.prototype, { scrollTo: vi.fn<() => void>() });
  vi.mocked(stopPrinting).mockReset();
  vi.mocked(printFile)
    .mockReset()
    .mockResolvedValue(new Uint8Array([1]));
  await settled(startExport);
  registerPageActions({ showNotice });
});

afterEach(() => settled(() => closeWindow(WindowName.EXPORT)));

test('draws the three trees and prepares the file of the first', async () => {
  await openPrint();
  expect(screen.getByRole('button', { name: printTexts.saving })).toBeDisabled();
  expect(modelButton(PrintModel.CANOPY)).toHaveAttribute('aria-pressed', 'true');
  await expect(savedName()).resolves.toMatch(/^raizes-copa-[a-z-]+-a2\.pdf$/u);
});

test('changes the tree and the paper', async () => {
  await openPrint();
  await press(modelButton(PrintModel.FAMILY));
  const name = new RegExp(`^${paperName(PaperSize.A3)}`, 'u');
  await press(screen.getByRole('button', { name }));
  await expect(savedName()).resolves.toMatch(/^raizes-familia-toda-[a-z-]+-a3\.pdf$/u);
  expect(screen.getByText(familyExplanation())).toBeVisible();
});

test('shows the drawing up close and whole again', async () => {
  await openPrint();
  await press(screen.getByRole('button', { name: printTexts.closeView }));
  await press(screen.getByRole('button', { name: printTexts.wholeView }));
  await press(screen.getByRole('button', { name: printTexts.closeView }));
  await press(modelButton(PrintModel.RINGS));
  expect(screen.getByRole('button', { name: printTexts.closeView })).toBeVisible();
});

test('starts with the whole family where few ancestors are known', async () => {
  await openPrint(familyWithPerson('child', { father: '', mother: '' }));
  expect(screen.getByText(familyExplanation())).toBeVisible();
});

test('says how many sheets the whole family of many people takes', async () => {
  await openPrint(crowdedFamily(LEVEL_COUNT));
  await press(modelButton(PrintModel.FAMILY));
  expect(screen.getByText(/^São \d+ folhas deste papel/u)).toBeVisible();
});

test('says how many generations fit in the rings and where the others are', async () => {
  await openPrint(crowdedFamily(DEEP_LEVEL_COUNT));
  await press(modelButton(PrintModel.RINGS));
  expect(screen.queryByText(/das \d+ gerações/u)).toBeNull();
  const count = modelButton(PrintModel.RINGS).textContent;
  const name = new RegExp(`^${paperName(PaperSize.A3)}`, 'u');
  await press(screen.getByRole('button', { name }));
  expect(
    screen.getByText(/^Cabem \d+ das \d+ gerações.*papel maior.*Família toda, com os Filtros/u),
  ).toBeVisible();
  expect(modelButton(PrintModel.RINGS)).not.toHaveTextContent(count);
  await settled(() => {
    viewState.confirmations = [];
  });
  await press(modelButton(PrintModel.CANOPY));
  await press(modelButton(PrintModel.RINGS));
  await press(screen.getByRole('button', { name }));
  expect(screen.getByText(/gerações.*Família toda\./u)).toBeVisible();
});

test('draws the family again after the filters change', async () => {
  await openPrint(crowdedFamily(LEVEL_COUNT));
  const count = modelButton(PrintModel.FAMILY).textContent;
  await settled(() => closeWindow(WindowName.EXPORT));
  viewState.confirmations = [];
  await settled(() => pageAction('openExport')(ExportScreen.PRINT));
  await treesDrawn();
  expect(modelButton(PrintModel.FAMILY)).not.toHaveTextContent(count);
});

test('says when the file is not written and tries again', async () => {
  vi.mocked(printFile).mockRejectedValueOnce(new TypeError('The worker stopped.'));
  await openPrint();
  await vi.waitFor(() => expect(showNotice).toHaveBeenCalledOnce(), waiting);
  const [text, retry] = showNotice.mock.calls.flat();
  expect(text).toBe(printTexts.failure);
  expect.assert(typeof retry === 'function');
  await settled(retry);
  await expect(savedName()).resolves.toContain('copa');
});

test('says when the tree is not drawn', async () => {
  canvases.actions.getContext.mockImplementation(() => {
    throw new TypeError('The canvas is locked.');
  });
  await openPrint();
  expect(showNotice).toHaveBeenCalledWith(
    printTexts.failure,
    expect.any(Function),
    expect.any(String),
  );
});

test('stops the file when the window closes', async () => {
  vi.mocked(printFile).mockReturnValue(Promise.withResolvers<Uint8Array<ArrayBuffer>>().promise);
  await openPrint();
  await vi.waitFor(() => expect(printFile).toHaveBeenCalledOnce(), waiting);
  await settled(() => closeWindow(WindowName.EXPORT));
  expect(stopPrinting).toHaveBeenCalledOnce();
  expect(createAddress).not.toHaveBeenCalled();
  expect(showNotice).not.toHaveBeenCalled();
});
