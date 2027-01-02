import { expect, test, vi } from 'vitest';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { checkTree, openTreeAlerts } from '#source/infrastructure/tree-alerts';
import worker from '#source/infrastructure/worker';
import { linkedStore } from '#tests/support/member-site';
import { memoryStore } from '#tests/support/memory-store';
import {
  correctMother,
  LATE_BIRTH_TITLE,
  watchedEnvironment,
  YOUNG_MOTHER_TITLE,
} from '#tests/support/watched-tree';
import {
  ADMINISTRATOR_EMAIL,
  environmentFor,
  listAt,
  RELATIVE_EMAIL,
} from '#tests/support/worker-calls';

const ALERTS_PATH = '/api/tree-alerts';
const FIRST_DAY = '2026-03-04T09:00:00.000Z';
const NEXT_DAY = '2026-03-05T09:00:00.000Z';
const both = [YOUNG_MOTHER_TITLE, LATE_BIRTH_TITLE];

async function ask(
  store: MemoryStore,
  path = ALERTS_PATH,
  { body, email = ADMINISTRATOR_EMAIL }: Question = {},
): Promise<WorkerAnswer> {
  const response = await worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { 'content-type': 'application/json' },
      method: body == null ? 'GET' : 'PATCH',
      ...(body != null && { body: JSON.stringify(body) }),
    }),
    watchedEnvironment(store, email),
  );
  const text = await response.text();
  return { body: parsedJson(text), response, text };
}

async function idOf(store: MemoryStore, title: string): Promise<string> {
  const alerts = await openTreeAlerts(watchedEnvironment(store));
  return alerts.find((alert) => alert.title === title)?.id ?? '';
}

async function runDaily(store: MemoryStore, moment: string): Promise<void> {
  vi.setSystemTime(moment);
  await worker.scheduled({ scheduledTime: Date.parse(moment) }, watchedEnvironment(store));
}

function titlesIn(value: unknown, key: string): ReadonlyArray<unknown> {
  return listAt(value, key).map((entry) => valueAt(entry, 'title'));
}

test('finds every day what looks wrong, and keeps the day of the first time', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const store = memoryStore();
  await runDaily(store, FIRST_DAY);
  const found = await openTreeAlerts(watchedEnvironment(store));
  expect(found).toMatchObject([
    { foundAt: FIRST_DAY, hasLivingPerson: true, title: YOUNG_MOTHER_TITLE },
    { foundAt: FIRST_DAY, title: LATE_BIRTH_TITLE },
  ]);
  await correctMother(store);
  await runDaily(store, NEXT_DAY);
  await expect(openTreeAlerts(watchedEnvironment(store))).resolves.toMatchObject([
    { foundAt: FIRST_DAY, title: LATE_BIRTH_TITLE },
  ]);
});

test('writes nothing when neither the tree nor its changes are new', async () => {
  const store = memoryStore();
  await checkTree(watchedEnvironment(store));
  const put = vi.spyOn(store, 'put');
  await expect(checkTree(watchedEnvironment(store))).resolves.toHaveLength(both.length);
  expect(put).not.toHaveBeenCalled();
});

test('fails when the build has no tree to check', async () => {
  const store = memoryStore();
  await expect(checkTree(environmentFor(store, ADMINISTRATOR_EMAIL))).rejects.toThrow(
    UnreadableFamilyError,
  );
});

test('never warns again about what was marked as right, until it is reopened', async () => {
  const store = memoryStore();
  const { body } = await ask(store);
  expect(titlesIn(body, 'alerts')).toStrictEqual(both);
  const path = `${ALERTS_PATH}/${await idOf(store, YOUNG_MOTHER_TITLE)}`;
  const settled = await ask(store, path, { body: { isSettled: true } });
  expect(listAt(settled.body, 'alerts')).toMatchObject([{ isSettled: true }, { isSettled: false }]);
  await expect(openTreeAlerts(watchedEnvironment(store))).resolves.toHaveLength(1);
  const reopened = await ask(store, path, { body: { isSettled: false } });
  expect(listAt(reopened.body, 'alerts')).toMatchObject([
    { isSettled: false },
    { isSettled: false },
  ]);
});

test('refuses a choice that it does not know', async () => {
  const store = memoryStore();
  await ask(store);
  const path = `${ALERTS_PATH}/${await idOf(store, YOUNG_MOTHER_TITLE)}`;
  const odd = await ask(store, path, { body: { isSettled: 'yes' } });
  expect(odd.response.status).toBe(HttpStatus.BAD_REQUEST);
  const lost = await ask(store, `${ALERTS_PATH}/lost`, { body: { isSettled: true } });
  expect(lost.response.status).toBe(HttpStatus.NOT_FOUND);
});

test('shows to each administrator only their own branch, and nothing to the family', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  await checkTree(watchedEnvironment(store));
  const own = await ask(store, ALERTS_PATH, { email: RELATIVE_EMAIL });
  expect(titlesIn(own.body, 'alerts')).toStrictEqual([LATE_BIRTH_TITLE]);
  const path = `${ALERTS_PATH}/${await idOf(store, YOUNG_MOTHER_TITLE)}`;
  const other = await ask(store, path, { body: { isSettled: true }, email: RELATIVE_EMAIL });
  expect(other.response.status).toBe(HttpStatus.NOT_FOUND);
  const relative = await ask(linkedStore('aunt'), ALERTS_PATH, { email: RELATIVE_EMAIL });
  expect(relative.response.status).toBe(HttpStatus.UNAUTHORIZED);
});

test('puts one line in the bell for each day with something new', async () => {
  const store = linkedStore('aunt');
  await checkTree(watchedEnvironment(store));
  const { body } = await ask(store, '/api/notifications');
  expect(listAt(body, 'treeAlerts')).toMatchObject([
    { count: both.length, title: YOUNG_MOTHER_TITLE },
  ]);
  expect(valueAt(listAt(body, 'treeAlerts').at(0), 'id')).toMatch(/^tree-alerts-\d{17}$/u);
  const relative = await ask(store, '/api/notifications', { email: RELATIVE_EMAIL });
  expect(listAt(relative.body, 'treeAlerts')).toStrictEqual([]);
});

type Question = { body?: JsonRecord; email?: string };
