import { setImmediate as nextTurn } from 'node:timers/promises';
import { vi } from 'vitest';

export async function leavePage(): Promise<void> {
  await nextTurn();
  vi.unstubAllGlobals();
}
