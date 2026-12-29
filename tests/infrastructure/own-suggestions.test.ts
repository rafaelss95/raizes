import { expect, test } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  listAt,
  review,
  sendJson,
  sendSuggestion,
} from '#tests/support/worker-calls';

const NOTE = 'note';

test('shows each person only their own suggestions, without who answered', async () => {
  const store = memoryStore();
  const id = await sentId(store);
  await sendSuggestion(store, { mensagem: 'other' }, ADMINISTRATOR_EMAIL);
  await review(store, id, { mensagem: NOTE, status: 'aguardando' });
  const { body, text } = await callWorker(store, 'GET', '/api/own-suggestions');
  const suggestions = listAt(body, 'sugestoes');
  expect(suggestions.map((suggestion) => valueAt(suggestion, 'id'))).toStrictEqual([id]);
  expect(valueAt(suggestions.at(0), 'status')).toBe('aguardando');
  expect(text).not.toContain(ADMINISTRATOR_EMAIL);
});

test('answers an unknown route of the own suggestions with not found', async () => {
  const { response } = await callWorker(memoryStore(), 'DELETE', '/api/own-suggestions');
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
});

test('takes a reply only from the sender, and only to a question', async () => {
  const store = memoryStore();
  const id = await sentId(store);
  const early = await reply(store, id, NOTE);
  await review(store, id, { mensagem: NOTE, status: 'aguardando' });
  const empty = await reply(store, id, ' ');
  const ofOther = await reply(store, id, NOTE, ADMINISTRATOR_EMAIL);
  const missing = await reply(store, 'missing', NOTE);
  const accepted = await reply(store, id, NOTE);
  expect([early, empty, ofOther, missing].map(({ body }) => valueAt(body, 'error'))).toStrictEqual([
    copy.text.replyNotExpected,
    copy.text.replyMissing,
    copy.text.suggestionNotFound,
    copy.text.suggestionNotFound,
  ]);
  expect(accepted.response.status).toBe(HttpStatus.SUCCESS);
  expect(valueAt(valueAt(accepted.body, 'sugestao'), 'status')).toBe('pendente');
});

function reply(
  store: MemoryStore,
  id: string,
  mensagem: string,
  email?: string,
): Promise<WorkerAnswer> {
  return sendJson(store, 'POST', `/api/own-suggestions/${id}`, {
    mensagem,
    ...(email != null && { email }),
  });
}

async function sentId(store: MemoryStore): Promise<string> {
  const { body } = await sendSuggestion(store, { mensagem: NOTE });
  return String(valueAt(body, 'id'));
}
