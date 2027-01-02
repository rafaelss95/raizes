import { MissingElementError } from '#source/errors/missing-element-error';
import { ControlElement } from '#tests/client/controls/fakes/control-element';

const CHANNEL_COUNT = 4;
const LETTER_PIXELS = 8;
const OPAQUE = 255;
const PICTURE_ADDRESS = 'data:image/png;base64,';
const SIDE_COUNT = 2;

export class FakeCanvas extends ControlElement {
  static failingKind: string | null = null;
  static readonly #painted = new Set<FakeCanvas>();
  static picture: Blob | null = new Blob(['picture']);
  override bounds = { bottom: 700, height: 200, left: 0, right: 0, top: 500, width: 0 };
  readonly calls: CanvasCall[] = [];
  override clientHeight = 600;
  height = 150;
  width = 300;
  readonly #context = recordingContext(this.calls);

  static forgetPainted(): void {
    FakeCanvas.#painted.clear();
  }

  static paintedCanvases(): ReadonlyArray<FakeCanvas> {
    return [...FakeCanvas.#painted];
  }

  getContext(kind = '2d'): object | null {
    if (kind === FakeCanvas.failingKind) {
      return null;
    }
    FakeCanvas.#painted.add(this);
    return this.#context;
  }

  setPointerCapture(pointerId: number): void {
    if (pointerId < 0) {
      throw new MissingElementError('pointer');
    }
  }

  toBlob(receive: (picture: Blob | null) => void): void {
    receive(FakeCanvas.picture);
  }

  toDataURL(): string {
    return PICTURE_ADDRESS;
  }
}

export function textsOn({ calls }: FakeCanvas): ReadonlyArray<string> {
  return calls.flatMap(({ name, text }) => (name === 'fillText' ? [text] : []));
}

function opaquePixels(values: ReadonlyArray<unknown>): Uint8ClampedArray {
  const [width = 0, height = 0] = values.slice(-SIDE_COUNT).map(Number);
  return new Uint8ClampedArray(width * height * CHANNEL_COUNT).fill(OPAQUE);
}

export function recordingContext(calls: CanvasCall[]): object {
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
          return {
            addColorStop: (): number => calls.length,
            data: String(name).endsWith('ImageData') ? opaquePixels(values) : null,
            width: text.length * LETTER_PIXELS,
          };
        }),
      set: (_target, name, value): boolean => {
        state.set(name, value);
        return true;
      },
    },
  );
}

export type CanvasCall = { name: string; text: string; values: ReadonlyArray<unknown> };
