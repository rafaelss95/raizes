import { vi } from 'vitest';

export const FREE_MOTION_QUERY = '(prefers-reduced-motion: no-preference)';

export enum MotionPreference {
  FREE = 'free',
  REDUCED = 'reduced',
}

const changes = new EventTarget();

export function preferMotion(preference: MotionPreference): void {
  const isFree = preference === MotionPreference.FREE;
  const otherMedia = matchMedia;
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: changes.addEventListener.bind(changes),
    matches: query === FREE_MOTION_QUERY ? isFree : otherMedia(query).matches,
    removeEventListener: changes.removeEventListener.bind(changes),
  }));
  changes.dispatchEvent(new Event('change'));
}
