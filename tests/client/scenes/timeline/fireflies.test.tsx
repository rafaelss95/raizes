import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { elementOf } from '#source/client/page/dom';
import { startFireflies } from '#source/client/scenes/timeline/fireflies';
import { settledAtOnce } from '#tests/client/windows/screen-page';

const FIREFLY_COUNT = 16;
const MINUTE_IN_MILLISECONDS = 60_000;

beforeEach(() => {
  document.body.innerHTML = '<div data-element="fireflies"></div>';
  vi.useFakeTimers({ now: new Date('2026-03-04T17:59:30') });
  settledAtOnce(startFireflies);
});

afterEach(() => {
  settledAtOnce(() => leaveRoot(elementOf('fireflies', HTMLElement)));
  vi.useRealTimers();
});

test('spreads the fireflies, each with its own flight', () => {
  const fireflies = [...elementOf('fireflies', HTMLElement).children];
  const flights = new Set(fireflies.map((firefly) => firefly.getAttribute('style')));
  expect(flights.size).toBe(FIREFLY_COUNT);
});

test('lights them when the night falls', () => {
  expect(document.documentElement).not.toHaveClass('night');
  vi.advanceTimersByTime(MINUTE_IN_MILLISECONDS);
  expect(document.documentElement).toHaveClass('night');
});
