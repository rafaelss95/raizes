import { vi } from 'vitest';

export class FakeRenderer {
  readonly dispose = vi.fn<() => void>();
  readonly forceContextLoss = vi.fn<() => void>();
  readonly render = vi.fn<() => void>();
  readonly setPixelRatio = vi.fn<(ratio: number) => void>();
  readonly setSize = vi.fn<(width: number, height: number) => void>();
}
