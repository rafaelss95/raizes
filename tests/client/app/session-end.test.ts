import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { watchSessionEnd } from '#source/client/app/session-end';
import { AccessKind } from '#source/infrastructure/access-kind';
import { HttpStatus } from '#source/infrastructure/http-status';

const HOUR_IN_SECONDS = 3600;
const RETRY_WAIT_IN_MILLISECONDS = 60_000;
const SECOND_IN_MILLISECONDS = 1000;
const LONG_WAIT_IN_MILLISECONDS = 7_202_000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function openPage(sessionSeconds: number | null, access?: AccessKind): Promise<OpenPage> {
  const reload = vi.fn<() => void>();
  const page = Object.assign(new EventTarget(), { documentElement: { dataset: { access } } });
  vi.stubGlobal('document', page);
  vi.stubGlobal('location', { reload });
  vi.stubGlobal('navigator', { onLine: true });
  watchSessionEnd(Promise.resolve({ linkedPersonId: null, sessionSeconds }));
  await vi.advanceTimersByTimeAsync(0);
  return { page, reload };
}

function serveSession(body: object, options: ResponseInit = {}): void {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(body, options)));
}

test('asks the server again when the session of a guest ends', async () => {
  const { reload } = await openPage(HOUR_IN_SECONDS, AccessKind.GUEST);
  vi.advanceTimersByTime(HOUR_IN_SECONDS * SECOND_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
  vi.advanceTimersByTime(SECOND_IN_MILLISECONDS);
  expect(reload).toHaveBeenCalledOnce();
});

test('asks the server again when the phone wakes after the end', async () => {
  const { page, reload } = await openPage(HOUR_IN_SECONDS, AccessKind.GUEST);
  page.dispatchEvent(new Event('visibilitychange'));
  expect(reload).not.toHaveBeenCalled();
  vi.setSystemTime(Date.now() + LONG_WAIT_IN_MILLISECONDS);
  page.dispatchEvent(new Event('visibilitychange'));
  expect(reload).toHaveBeenCalledOnce();
});

test('leaves the page of the family open', async () => {
  const { reload } = await openPage(null);
  await vi.advanceTimersByTimeAsync(LONG_WAIT_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
});

test('asks for the time of a guest again when the first answer fails', async () => {
  const { reload } = await openPage(null, AccessKind.GUEST);
  serveSession({ sessionSeconds: HOUR_IN_SECONDS });
  await vi.advanceTimersByTimeAsync(HOUR_IN_SECONDS * SECOND_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(RETRY_WAIT_IN_MILLISECONDS + SECOND_IN_MILLISECONDS);
  expect(reload).toHaveBeenCalledOnce();
});

test('opens the page of a guest again when nothing tells the time, once online', async () => {
  const { reload } = await openPage(null, AccessKind.GUEST);
  serveSession({}, { status: HttpStatus.UNAUTHORIZED });
  vi.stubGlobal('navigator', { onLine: false });
  await vi.advanceTimersByTimeAsync(RETRY_WAIT_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
  vi.stubGlobal('navigator', { onLine: true });
  await vi.advanceTimersByTimeAsync(RETRY_WAIT_IN_MILLISECONDS);
  expect(reload).toHaveBeenCalledOnce();
});

type OpenPage = { page: EventTarget; reload: () => void };
