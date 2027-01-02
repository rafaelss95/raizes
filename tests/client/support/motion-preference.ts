import { vi } from 'vitest';

const FREE_MOTION_QUERY = '(prefers-reduced-motion: no-preference)';

export enum MotionPreference {
  FREE = 'free',
  REDUCED = 'reduced',
}

export function preferMotion(preference: MotionPreference): void {
  const isFree = preference === MotionPreference.FREE;
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: vi.fn<() => void>(),
    matches: query === FREE_MOTION_QUERY && isFree,
    removeEventListener: vi.fn<() => void>(),
  }));
}
