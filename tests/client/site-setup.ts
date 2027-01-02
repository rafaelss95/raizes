import { vi } from 'vitest';

vi.mock(import('#source/client/app/react-root'), () => ({
  leaveRoot: vi.fn<() => void>(),
  showIn: vi.fn<() => void>(),
}));
