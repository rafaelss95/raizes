const LETTER_PIXELS = 8;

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

function opaquePixels(values: ReadonlyArray<unknown>): Uint8ClampedArray {
  const [width = 0, height = 0] = values.slice(-2).map(Number);
  return new Uint8ClampedArray(width * height * 4).fill(255);
}

export type CanvasCall = { name: string; text: string; values: ReadonlyArray<unknown> };
