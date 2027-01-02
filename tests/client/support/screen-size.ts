import { vi } from 'vitest';

export function showScreenSize(isSmallScreen = false): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: vi.fn<() => void>(),
    matches: isSmallScreen && query.includes('width'),
    removeEventListener: vi.fn<() => void>(),
  }));
}
