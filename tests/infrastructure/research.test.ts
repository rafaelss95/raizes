import { expect, test, vi } from 'vitest';
import { copy, messageTooLongText } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { memoryStore } from '#tests/support/memory-store';
import { SEARCHED_BRANCH_ID } from '#tests/support/research-file';
import { ADMINISTRATOR_EMAIL, callWorker, listAt, sendJson } from '#tests/support/worker-calls';

const MAXIMUM_LENGTH = 500;
const PATH = '/api/research';
const FIND_PATH = `${PATH}/${SEARCHED_BRANCH_ID}`;
const administrator = { email: ADMINISTRATOR_EMAIL };

vi.mock(import('#data/research-panel.txt'), async () => {
  const { researchFile } = await import('#tests/support/research-file');
  return researchFile();
});

test('shows the research only to an administrator', async () => {
  const store = memoryStore();
  const refused = await callWorker(store, 'GET', PATH);
  const sent = await sendJson(store, 'POST', FIND_PATH, { mensagem: 'book 7' });
  expect(refused.response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(refused.text).not.toContain(SEARCHED_BRANCH_ID);
  expect(sent.response.status).toBe(HttpStatus.UNAUTHORIZED);
  const { body } = await callWorker(store, 'GET', PATH, administrator);
  expect(valueAt(listAt(body, 'branches').at(0), 'id')).toBe(SEARCHED_BRANCH_ID);
  expect(listAt(body, 'finds')).toStrictEqual([]);
});

test('keeps each find of a branch', async () => {
  const store = memoryStore();
  const messages = ['book 7', 'sheet 56'];
  for (const mensagem of messages) {
    await sendJson(store, 'POST', FIND_PATH, { ...administrator, mensagem });
  }
  const { body } = await callWorker(store, 'GET', PATH, administrator);
  const kept = listAt(body, 'finds').map((find) => valueAt(find, 'mensagem'));
  expect(new Set(kept)).toStrictEqual(new Set(messages));
});

test('refuses a find without content, too long, or of an unknown branch', async () => {
  const store = memoryStore();
  const empty = await sendJson(store, 'POST', FIND_PATH, { ...administrator, mensagem: ' ' });
  const long = await sendJson(store, 'POST', FIND_PATH, {
    ...administrator,
    mensagem: 'a'.repeat(MAXIMUM_LENGTH + 1),
  });
  const unknown = await sendJson(store, 'POST', `${PATH}/other`, {
    ...administrator,
    mensagem: 'book 7',
  });
  expect([empty, long, unknown].map(({ body }) => valueAt(body, 'error'))).toStrictEqual([
    copy.text.researchFindMissing,
    messageTooLongText(MAXIMUM_LENGTH),
    copy.text.researchBranchNotFound,
  ]);
});
