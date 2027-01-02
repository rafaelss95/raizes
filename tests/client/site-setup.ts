import { vi } from 'vitest';

vi.mock(import('#source/client/controls/drawn-menu'), () => ({
  startDrawnMenu: vi.fn<() => void>(),
}));
