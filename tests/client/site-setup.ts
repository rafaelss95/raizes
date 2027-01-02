import { vi } from 'vitest';

vi.mock(import('#source/client/windows/window-layer'), () => ({
  startWindowLayer: vi.fn<() => void>(),
}));
