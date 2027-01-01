import { expect, test } from 'vitest';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { MemoryStore } from '#tests/support/memory-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { RequestState, RESEARCH_REQUESTS_PATH } from '#source/infrastructure/wire-format';
import { askSite, linkedStore } from '#tests/support/member-site';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const owner = { email: ADMINISTRATOR_EMAIL };

async function mark(store: MemoryStore, body: JsonRecord): Promise<number> {
  const { response } = await askSite(store, RESEARCH_REQUESTS_PATH, {
    ...owner,
    body,
    method: 'POST',
  });
  return response.status;
}

test('keeps what was asked, and a later mark replaces only its own question', async () => {
  const store = memoryStore();
  await mark(store, { questionIds: ['one', 'two'], state: RequestState.ASKED });
  await mark(store, { questionIds: ['two'], state: RequestState.REOPENED });
  const { body } = await askSite(store, RESEARCH_REQUESTS_PATH, owner);
  expect(body).toMatchObject({
    requests: { one: { state: RequestState.ASKED }, two: { state: RequestState.REOPENED } },
    searches: [],
  });
});

test('refuses everyone but the owner', async () => {
  const stores = [linkedStore('child'), linkedStore('child', AccessProfile.ADMINISTRATOR)];
  const answers = await Promise.all(stores.map((store) => askSite(store, RESEARCH_REQUESTS_PATH)));
  expect(answers.map(({ response }) => response.status)).toStrictEqual([
    HttpStatus.FORBIDDEN,
    HttpStatus.FORBIDDEN,
  ]);
});

test('never serves the file of the searches', async () => {
  const { response } = await askSite(memoryStore(), '/research-searches.json', owner);
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
});

test.each([
  { questionIds: [], state: RequestState.ASKED },
  { questionIds: ['one', null], state: RequestState.ASKED },
  { questionIds: ['not an id'], state: RequestState.ASKED },
  { questionIds: Array.from({ length: 51 }, () => 'one'), state: RequestState.ASKED },
  { questionIds: ['one'], state: 'lost' },
])('refuses a mark it cannot read, case %#', async (body) => {
  await expect(mark(memoryStore(), body)).resolves.toBe(HttpStatus.BAD_REQUEST);
});

test('knows only two methods', async () => {
  const { response } = await askSite(memoryStore(), RESEARCH_REQUESTS_PATH, {
    ...owner,
    method: 'DELETE',
  });
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
});
