import { vi } from 'vitest';

vi.mock(import('#source/client/app/react-root'), () => ({
  leaveRoot: vi.fn<() => void>(),
  showIn: vi.fn<() => void>(),
}));

vi.mock(import('#source/client/controls/drawn-menu'), () => ({
  startDrawnMenu: vi.fn<() => void>(),
}));

vi.mock(import('#source/client/controls/drawn-messages'), () => ({
  startDrawnMessages: vi.fn<() => void>(),
}));

vi.mock(import('#source/client/controls/drawn-filters'), async () => {
  const { registerPageActions } = await import('#source/client/app/page-actions');
  const showFilters = vi.fn<() => void>();
  return { startDrawnFilters: (): void => registerPageActions({ showFilters }) };
});
