import { vi } from 'vitest';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakePath } from '#tests/client/scenes/fakes/fake-path';

const drawing = new FakeCanvas('canvas');

export function drawOnFakeCanvases(): CanvasActions {
  const actions = {
    getContext: vi.fn<() => object | null>(() => drawing.getContext()),
    toBlob: vi.fn<HTMLCanvasElement['toBlob']>((receive) => receive(new Blob(['picture']))),
    toDataURL: vi.fn<() => string>(() => drawing.toDataURL()),
  };
  Object.assign(HTMLCanvasElement.prototype, actions);
  vi.stubGlobal('Path2D', FakePath);
  return actions;
}

type CanvasActions = {
  getContext: ReturnType<typeof vi.fn<() => object | null>>;
  toBlob: ReturnType<typeof vi.fn<HTMLCanvasElement['toBlob']>>;
  toDataURL: ReturnType<typeof vi.fn<() => string>>;
};
