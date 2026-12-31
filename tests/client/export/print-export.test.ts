import { beforeEach, expect, test, vi } from 'vitest';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import { pageAction } from '#source/client/app/page-actions';
import { ExportScreen } from '#source/client/export/export-screens';
import { printModels } from '#source/client/scenes/print-tree/print-paper';
import { PrintModel } from '#source/client/scenes/print-tree/print-types';
import { modelText, printTexts } from '#source/client/texts/print-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlMatching, controlOf } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakePrintWorker } from '#tests/client/scenes/fakes/fake-print-worker';
import { familyWithPerson } from '#tests/support/scene-family';

const QUIET_IN_MILLISECONDS = 1000;
const ROUND_LIMIT = 200;

async function openPrint(look: WholePageLook = {}): Promise<void> {
  openWholePage(look);
  pageAction('openExport')(ExportScreen.PRINT);
  await settledDrawing();
}

async function settledDrawing(isSettled = isEveryTreeDrawn): Promise<void> {
  for (let round = 0; round < ROUND_LIMIT && !isSettled(); round += 1) {
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(1);
  }
  await vi.advanceTimersByTimeAsync(QUIET_IN_MILLISECONDS);
}

function isEveryTreeDrawn(): boolean {
  const counts = printModels.map((model) => controlOf(`print-count-${model}`).textContent);
  return counts.every((text) => text.length > 0);
}

async function writeFile(): Promise<void> {
  FakePrintWorker.last().answer(new Uint8Array([1]));
  await vi.advanceTimersByTimeAsync(1);
}

beforeEach(() => {
  vi.stubGlobal('Worker', FakePrintWorker);
});

test('draws the three trees and prepares the file of the first', async () => {
  await openPrint();
  for (const model of Object.values(PrintModel)) {
    expect(controlOf('print-models').innerHTML).toContain(modelText(model).name);
    expect(controlOf(`print-count-${model}`).textContent).not.toBe('');
  }
  expect(controlOf('print-save').textContent).toBe(printTexts.saving);
  await writeFile();
  expect(controlOf('print-save').textContent).toBe(printTexts.save);
  expect(controlOf('print-save')).toHaveProperty(
    'download',
    expect.stringMatching(/^raizes-copa-[a-z-]+-a2\.pdf$/u),
  );
});

test('changes the tree and the paper', async () => {
  await openPrint();
  controlMatching('[data-model="family"]').fire('click');
  controlMatching('[data-paper="a3"]').fire('click');
  await vi.advanceTimersByTimeAsync(QUIET_IN_MILLISECONDS);
  await writeFile();
  expect(controlOf('print-explanation').textContent).toBe(modelText(PrintModel.FAMILY).explanation);
  expect(controlOf('print-save')).toHaveProperty(
    'download',
    expect.stringMatching(/^raizes-familia-toda-[a-z-]+-a3\.pdf$/u),
  );
});

test('shows the drawing up close and whole again', async () => {
  await openPrint();
  controlOf('print-zoom').click();
  expect(controlOf('print-desk').dataset.zoom).toBe('true');
  expect(controlOf('print-zoom').textContent).toBe(printTexts.wholeView);
  controlOf('print-zoom').click();
  expect(controlOf('print-desk').dataset.zoom).toBe('false');
});

test('starts with the whole family where few ancestors are known', async () => {
  await openPrint({ family: familyWithPerson('child', { father: '', mother: '' }) });
  expect(controlOf('print-explanation').textContent).toBe(modelText(PrintModel.FAMILY).explanation);
});

test('says when the file is not written and tries again', async () => {
  await openPrint();
  FakePrintWorker.last().answer(null);
  await vi.advanceTimersByTimeAsync(1);
  expect(controlOf('notice-text').textContent).toBe(printTexts.failure);
  controlOf('notice-undo').click();
  await settledDrawing();
  await writeFile();
  expect(controlOf('print-save').textContent).toBe(printTexts.save);
});

test('says when the tree is not drawn', async () => {
  openWholePage();
  vi.spyOn(FakeCanvas.prototype, 'getContext').mockImplementationOnce(() => {
    throw new TypeError('The canvas is locked.');
  });
  pageAction('openExport')(ExportScreen.PRINT);
  await settledDrawing(() => controlOf('notice-text').textContent.length > 0);
  expect(controlOf('notice-text').textContent).toBe(printTexts.failure);
});

test('stops the drawing and the file when the window closes', async () => {
  await openPrint();
  controlMatching('[data-element="export-modal"] [data-dismiss]').fire('click');
  await writeFile();
  expect(controlOf('print-save').textContent).toBe(printTexts.saving);
});
