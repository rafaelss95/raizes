import { beforeEach, expect, test, vi } from 'vitest';
import { printFile, stopPrinting } from '#source/client/scenes/print-tree/print-file';
import { MissingFileError } from '#source/errors/missing-file-error';
import { FakePrintWorker } from '#tests/client/scenes/fakes/fake-print-worker';
import { sampleSheet } from '#tests/client/scenes/fakes/sample-sheet';

const paper = { paperWidth: 420, title: 'Lago' };

beforeEach(() => {
  vi.stubGlobal('Worker', FakePrintWorker);
});

test('gives the bytes that the worker writes', async () => {
  const bytes = new Uint8Array([1]);
  const written = printFile(sampleSheet, paper);
  const worker = FakePrintWorker.last();
  expect(worker.postMessage).toHaveBeenCalledWith(
    { ...paper, sheet: sampleSheet },
    { transfer: [] },
  );
  worker.answer(bytes);
  await expect(written).resolves.toBe(bytes);
  expect(worker.terminate).toHaveBeenCalledOnce();
});

test('says when the worker writes nothing', async () => {
  const written = printFile(sampleSheet, paper);
  FakePrintWorker.last().answer(null);
  await expect(written).rejects.toThrow(MissingFileError);
});

test('stops the worker of a file that nobody waits for', async () => {
  const first = printFile(sampleSheet, paper);
  const worker = FakePrintWorker.last();
  const second = printFile(sampleSheet, paper);
  await expect(first).rejects.toThrow(MissingFileError);
  expect(worker.terminate).toHaveBeenCalledOnce();
  stopPrinting();
  await expect(second).rejects.toThrow(MissingFileError);
});
