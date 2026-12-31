import { expect, vi } from 'vitest';
import type { PrintAnswer, PrintRequest } from '#source/client/scenes/print-tree/print-file';

export class FakePrintWorker extends EventTarget {
  static readonly #created: FakePrintWorker[] = [];
  readonly postMessage = vi.fn<(request: PrintRequest) => void>();
  readonly terminate = vi.fn<() => void>();

  constructor() {
    super();
    FakePrintWorker.#created.push(this);
  }

  static last(): FakePrintWorker {
    const worker = FakePrintWorker.#created.at(-1);
    expect.assert(worker != null);
    return worker;
  }

  answer(bytes: PrintAnswer['bytes']): void {
    this.dispatchEvent(new MessageEvent('message', { data: { bytes } }));
  }
}
