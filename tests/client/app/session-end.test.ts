import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { watchSessionEnd } from '#source/client/app/session-end';

const HOUR_IN_SECONDS = 3600;
const SECOND_IN_MILLISECONDS = 1000;
const LONG_WAIT_IN_MILLISECONDS = 7_202_000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function openPage(): OpenPage {
  const reload = vi.fn<() => void>();
  const page = new EventTarget();
  vi.stubGlobal('document', page);
  vi.stubGlobal('location', { reload });
  return { page, reload };
}

test('asks the server again when the session of a guest ends', () => {
  const { reload } = openPage();
  watchSessionEnd(HOUR_IN_SECONDS);
  vi.advanceTimersByTime(HOUR_IN_SECONDS * SECOND_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
  vi.advanceTimersByTime(SECOND_IN_MILLISECONDS);
  expect(reload).toHaveBeenCalledOnce();
});

test('asks the server again when the phone wakes after the end', () => {
  const { page, reload } = openPage();
  watchSessionEnd(HOUR_IN_SECONDS);
  page.dispatchEvent(new Event('visibilitychange'));
  expect(reload).not.toHaveBeenCalled();
  vi.setSystemTime(Date.now() + LONG_WAIT_IN_MILLISECONDS);
  page.dispatchEvent(new Event('visibilitychange'));
  expect(reload).toHaveBeenCalledOnce();
});

test('leaves the page of the family open', () => {
  const { reload } = openPage();
  watchSessionEnd(null);
  vi.advanceTimersByTime(LONG_WAIT_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
});

type OpenPage = { page: EventTarget; reload: () => void };
