import { expect, test } from 'vitest';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { memoryStore } from '#tests/support/memory-store';
import { callWorker, environmentFor, RELATIVE_EMAIL } from '#tests/support/worker-calls';

test('refuses the administrator routes without the token', async () => {
  const store = memoryStore();
  const answers = await Promise.all([
    callWorker(store, 'GET', '/api/sugestoes'),
    callWorker(store, 'DELETE', '/api/sugestoes/abc'),
    callWorker(store, 'GET', '/api/anexos/abc'),
    callWorker(store, 'GET', '/api/sugestoes', { headers: { authorization: 'Bearer wrong' } }),
  ]);
  expect(answers.map(({ response }) => response.status)).toStrictEqual(
    answers.map(() => HttpStatus.UNAUTHORIZED),
  );
});

test('refuses every token while the Worker has none', async () => {
  const store = memoryStore();
  const { default: worker } = await import('#source/infrastructure/worker');
  const response = await worker.fetch(
    new Request('http://localhost/api/sugestoes', { headers: { authorization: 'Bearer ' } }),
    { ...environmentFor(store, RELATIVE_EMAIL), ADMIN_TOKEN: '' },
  );
  expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
});

test('answers an unknown route of the administrator with not found', async () => {
  const store = memoryStore();
  const answers = await Promise.all([
    callWorker(store, 'GET', '/api/other', { isAdministrator: true }),
    callWorker(store, 'PUT', '/api/sugestoes/abc', { isAdministrator: true }),
    callWorker(store, 'DELETE', '/api/sugestoes', { isAdministrator: true }),
  ]);
  expect(answers.map(({ response }) => response.status)).toStrictEqual(
    answers.map(() => HttpStatus.NOT_FOUND),
  );
  expect(answers.at(0)?.body).toStrictEqual({ error: copy.text.notFound, ok: false });
});
