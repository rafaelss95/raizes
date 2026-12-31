import { expect, test } from 'vitest';
import { ACCESS_PATH, TOUR_PATH } from '#source/infrastructure/wire-format';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, callWorker } from '#tests/support/worker-calls';

const GUEST_EMAIL = 'guest@example.test';
const OTHER_EMAIL = 'cousin@example.test';

test.each([
  { email: OTHER_EMAIL, kind: 'family' },
  { email: GUEST_EMAIL, kind: 'guest' },
])('remembers the tour of a $kind visitor until they lose the access', async ({ email, kind }) => {
  const store = memoryStore();
  store.entries.set(`acesso:${email}`, { text: JSON.stringify({ kind }) });
  await callWorker(store, 'POST', TOUR_PATH, { email });
  const own = await callWorker(store, 'GET', ACCESS_PATH, { email });
  const other = await callWorker(store, 'GET', ACCESS_PATH);
  expect(own.body).toMatchObject({ hasSeenTour: true });
  expect(other.body).toMatchObject({ hasSeenTour: false });
  await callWorker(store, 'DELETE', `/api/access-emails/${email}`, { email: ADMINISTRATOR_EMAIL });
  expect([...store.entries.keys()].some((key) => key.includes(email))).toBe(false);
});
