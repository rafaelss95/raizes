import { vi } from 'vitest';

vi.mock(import('#source/client/windows/window-layer'), () => ({
  startWindowLayer: vi.fn<() => void>(),
}));

vi.mock(import('#source/client/controls/drawn-menu'), () => ({
  startDrawnMenu: vi.fn<() => void>(),
}));
