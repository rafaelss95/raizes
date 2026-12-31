import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { printFile, stopPrinting } from '#source/client/scenes/print-tree/print-file';
import { MissingFileError } from '#source/errors/missing-file-error';
import { FakePrintWorker } from '#tests/client/scenes/fakes/fake-print-worker';
import { sampleSheet } from '#tests/client/scenes/fakes/sample-sheet';

const paper = { paperWidth: 420, title: 'Sample tree' };

beforeEach(() => {
  vi.stubGlobal('Worker', FakePrintWorker);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('writes the file away from the page', async () => {
  const printing = printFile(sampleSheet, paper);
  const worker = FakePrintWorker.last();
  expect(worker.postMessage).toHaveBeenCalledExactlyOnceWith(
    { ...paper, sheet: sampleSheet },
    { transfer: [] },
  );
  worker.answer(new Uint8Array([1]));
  await expect(printing).resolves.toStrictEqual(new Uint8Array([1]));
  expect(worker.terminate).toHaveBeenCalledOnce();
});

test.each([
  {
    fail: (): void => {
      FakePrintWorker.last().answer(null);
    },
    name: 'does not write it',
  },
  {
    fail: (): void => {
      FakePrintWorker.last().dispatchEvent(new Event('error'));
    },
    name: 'breaks',
  },
  { fail: stopPrinting, name: 'is stopped' },
  {
    fail: (): void => {
      printFile(sampleSheet, paper).catch(() => null);
    },
    name: 'is asked for another file',
  },
])('fails when the writer $name', async ({ fail }) => {
  const printing = printFile(sampleSheet, paper);
  fail();
  await expect(printing).rejects.toThrow(MissingFileError);
});
