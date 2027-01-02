import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Visitor } from '#source/client/access/access-client';
import { watchSessionEnd } from '#source/client/app/session-end';
import { AccessProfile } from '#source/infrastructure/access-profile';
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

async function openPage(
  answer: Pick<Visitor, 'sessionSeconds'> | null,
  access?: AccessProfile,
): Promise<OpenPage> {
  const reload = vi.fn<() => void>();
  const page = Object.assign(new EventTarget(), { documentElement: { dataset: { access } } });
  vi.stubGlobal('document', page);
  vi.stubGlobal('location', { reload });
  vi.stubGlobal('navigator', { onLine: true });
  watchSessionEnd(
    Promise.resolve({
      isAnswered: answer != null,
      isNew: false,
      linkedPersonId: null,
      sessionSeconds: answer?.sessionSeconds ?? null,
    }),
  );
  await vi.advanceTimersByTimeAsync(0);
  return { page, reload };
}

function serveSession(body: object, options: ResponseInit = {}): void {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(body, options)));
}

test('asks the server again when the session of a guest ends', async () => {
  const { reload } = await openPage({ sessionSeconds: HOUR_IN_SECONDS }, AccessProfile.GUEST);
  vi.advanceTimersByTime(HOUR_IN_SECONDS * SECOND_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
  vi.advanceTimersByTime(SECOND_IN_MILLISECONDS);
  expect(reload).toHaveBeenCalledOnce();
});

test('asks the server again when the phone wakes after the end', async () => {
  const { page, reload } = await openPage({ sessionSeconds: HOUR_IN_SECONDS }, AccessProfile.GUEST);
  page.dispatchEvent(new Event('visibilitychange'));
  expect(reload).not.toHaveBeenCalled();
  vi.setSystemTime(Date.now() + LONG_WAIT_IN_MILLISECONDS);
  page.dispatchEvent(new Event('visibilitychange'));
  expect(reload).toHaveBeenCalledOnce();
});

test.each([
  { access: AccessProfile.FAMILY, answer: null, page: 'the page of the family' },
  { access: AccessProfile.GUEST, answer: { sessionSeconds: null }, page: 'its view as a guest' },
])('leaves $page open to the family', async ({ access, answer }) => {
  const { reload } = await openPage(answer, access);
  await vi.advanceTimersByTimeAsync(LONG_WAIT_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
});

test('keeps asking for the time of a guest while no answer comes', async () => {
  const { reload } = await openPage(null, AccessProfile.GUEST);
  serveSession({}, { status: HttpStatus.FAILURE });
  await vi.advanceTimersByTimeAsync(LONG_WAIT_IN_MILLISECONDS);
  vi.stubGlobal('navigator', { onLine: false });
  serveSession({}, { status: HttpStatus.UNAUTHORIZED });
  await vi.advanceTimersByTimeAsync(RETRY_WAIT_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
  vi.stubGlobal('navigator', { onLine: true });
  await vi.advanceTimersByTimeAsync(RETRY_WAIT_IN_MILLISECONDS + SECOND_IN_MILLISECONDS);
  expect(reload).toHaveBeenCalledOnce();
});

test('counts the time of a guest from the answer that comes late', async () => {
  const { reload } = await openPage(null, AccessProfile.GUEST);
  serveSession({ sessionSeconds: HOUR_IN_SECONDS });
  await vi.advanceTimersByTimeAsync(HOUR_IN_SECONDS * SECOND_IN_MILLISECONDS);
  expect(reload).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(RETRY_WAIT_IN_MILLISECONDS + SECOND_IN_MILLISECONDS);
  expect(reload).toHaveBeenCalledOnce();
});

type OpenPage = { page: EventTarget; reload: () => void };
