import { cleanup, configure } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';

const consoleMethods = ['error', 'warn'] as const;
const LAST_TURN_COUNT = 10;
const consoleMessages: string[] = [];

beforeAll(() => {
  configure({ testIdAttribute: 'data-part' });
  MotionGlobalConfig.skipAnimations = true;
});

beforeEach(() => {
  consoleMessages.length = 0;
  for (const method of consoleMethods) {
    vi.spyOn(console, method).mockImplementation((...parts: ReadonlyArray<unknown>) => {
      consoleMessages.push(parts.map(String).join(' '));
    });
  }
  vi.spyOn(globalThis, 'scrollTo').mockReturnValue();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  if (consoleMessages.length > 0) {
    throw new ConsoleMessageError(`The test wrote to the console:\n${consoleMessages.join('\n')}.`);
  }
});

afterAll(async () => {
  for (let turn = 0; turn < LAST_TURN_COUNT; turn += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
});

class ConsoleMessageError extends Error {
  override name = 'ConsoleMessageError';
}
