import { vi } from 'vitest';

export function holdFrames(): HeldFrames {
  const waiting: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => waiting.push(run));
  const cancel = vi.fn<(request: number) => void>();
  vi.stubGlobal('cancelAnimationFrame', cancel);
  return { cancel, waiting };
}

export type HeldFrames = {
  cancel: ReturnType<typeof vi.fn<(request: number) => void>>;
  waiting: FrameRequestCallback[];
};
