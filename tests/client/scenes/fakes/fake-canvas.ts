import { vi } from 'vitest';
import { MissingElementError } from '#source/errors/missing-element-error';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const LETTER_PIXELS = 8;

export class FakeCanvas extends FakeElement {
  readonly calls: CanvasCall[] = [];
  height = 150;
  width = 300;
  readonly #context = recordingContext(this.calls);

  getContext(): object | null {
    return this.#context;
  }

  setPointerCapture(pointerId: number): void {
    if (pointerId < 0) {
      throw new MissingElementError('pointer');
    }
  }
}

export function textsOn({ calls }: FakeCanvas): ReadonlyArray<string> {
  return calls.flatMap(({ name, text }) => (name === 'fillText' ? [text] : []));
}

function recordingContext(calls: CanvasCall[]): object {
  const state = new Map<string | symbol, unknown>();
  return new Proxy(
    {},
    {
      get: (_target, name): unknown =>
        state.get(name) ??
        ((...values: ReadonlyArray<unknown>): object => {
          const [first] = values;
          const text = String(first);
          calls.push({ name: String(name), text, values });
          return { addColorStop: vi.fn<() => void>(), width: text.length * LETTER_PIXELS };
        }),
      set: (_target, name, value): boolean => {
        state.set(name, value);
        return true;
      },
    },
  );
}

export type CanvasCall = { name: string; text: string; values: ReadonlyArray<unknown> };
