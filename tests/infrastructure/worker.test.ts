import { expect, test, vi } from 'vitest';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import worker from '#source/infrastructure/worker';
import { memoryStore } from '#tests/support/memory-store';
import { callWorker } from '#tests/support/worker-calls';

test('answers a path outside the API with a plain not found', async () => {
  const { response, text } = await callWorker(memoryStore(), 'GET', '/missing');
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
  expect(text).toBe(copy.text.pageNotFound);
});

test('answers a refusal with its status and its text', async () => {
  const { body, response } = await callWorker(memoryStore(), 'GET', '/api/sugestoes');
  expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(body).toStrictEqual({ erro: copy.text.unauthorized, ok: false });
  expect(response.headers.get('cache-control')).toBe('no-store');
});

test('logs a failure of the store and answers without its details', async () => {
  const log = vi.spyOn(console, 'error').mockReturnValue();
  const store = memoryStore();
  const failure = new RangeError('The store is away.');
  store.get = async (): Promise<string | null> => {
    await Promise.resolve();
    throw failure;
  };
  const response = await worker.fetch(
    new Request('https://site.test/api/sugestoes', {
      body: JSON.stringify({ mensagem: 'text' }),
      method: 'POST',
    }),
    { SUGESTOES: store },
  );
  expect(response.status).toBe(HttpStatus.FAILURE);
  await expect(response.json()).resolves.toStrictEqual({ erro: copy.text.failure, ok: false });
  expect(log).toHaveBeenCalledWith(failure);
  log.mockRestore();
});
