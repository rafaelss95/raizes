import type { PrintPaper, PrintSheet } from '#source/client/scenes/print-tree/print-types';
import { MissingFileError } from '#source/errors/missing-file-error';

const printing: PrintingWork = { stop: null };

export function printFile(sheet: PrintSheet, paper: PrintPaper): Promise<Uint8Array<ArrayBuffer>> {
  stopPrinting();
  const worker = new Worker(new URL('print-worker.ts', import.meta.url), { type: 'module' });
  const request: PrintRequest = { ...paper, sheet };
  return new Promise((resolve, reject) => {
    const finish = (bytes: PrintAnswer['bytes']): void => {
      worker.terminate();
      printing.stop = null;
      if (bytes == null) {
        reject(new MissingFileError('The file to print was not written'));
      } else {
        resolve(bytes);
      }
    };
    printing.stop = (): void => {
      finish(null);
    };
    worker.addEventListener('message', ({ data }: MessageEvent<PrintAnswer>) => {
      finish(data.bytes);
    });
    worker.addEventListener('error', () => {
      finish(null);
    });
    worker.postMessage(request, { transfer: [] });
  });
}

export function stopPrinting(): void {
  printing.stop?.();
}

export type PrintAnswer = { bytes: Uint8Array<ArrayBuffer> | null };

export type PrintRequest = PrintPaper & SheetToPrint;

type PrintingWork = { stop: (() => void) | null };

type SheetToPrint = { sheet: PrintSheet };
