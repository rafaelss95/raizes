import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startPresence } from '#source/client/access/presence';

const INTERVAL_IN_MILLISECONDS = 300_000;
const CALLS_AFTER_RETURN = 2;
const page = Object.assign(new EventTarget(), { hidden: false });
const request = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('document', page);
  request.mockReset();
  request.mockResolvedValue(Response.json({ ok: true }));
  vi.stubGlobal('fetch', request);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function showPage(isShown: boolean): void {
  page.hidden = !isShown;
  page.dispatchEvent(new Event('visibilitychange'));
}

test('tells the server every five minutes that the page is in use, and not while it is hidden', () => {
  showPage(true);
  startPresence();
  expect(request).not.toHaveBeenCalled();
  vi.advanceTimersByTime(INTERVAL_IN_MILLISECONDS);
  expect(request).toHaveBeenCalledOnce();
  showPage(false);
  vi.advanceTimersByTime(INTERVAL_IN_MILLISECONDS);
  expect(request).toHaveBeenCalledOnce();
  showPage(true);
  expect(request).toHaveBeenCalledTimes(CALLS_AFTER_RETURN);
  showPage(true);
  expect(request).toHaveBeenCalledTimes(CALLS_AFTER_RETURN);
});
