import { cleanup, configure } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { noop } from '#source/client/design-system/noop';

const consoleMethods = ['error', 'warn'] as const;
const consoleMessages: string[] = [];

beforeAll(() => {
  configure({ testIdAttribute: 'data-part' });
  MotionGlobalConfig.skipAnimations = true;
  Object.assign(Element.prototype, { scrollIntoView: noop, scrollTo: scrollElementTo });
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

afterEach(async () => {
  cleanup();
  await nextTurn();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  if (consoleMessages.length > 0) {
    throw new ConsoleMessageError(`The test wrote to the console:\n${consoleMessages.join('\n')}.`);
  }
});

function scrollElementTo(this: Element, left: number, top: number): void {
  this.scrollLeft = left;
  this.scrollTop = top;
}

class ConsoleMessageError extends Error {
  override name = 'ConsoleMessageError';
}
