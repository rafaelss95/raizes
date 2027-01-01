import { expect, test } from 'vitest';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, callWorker } from '#tests/support/worker-calls';

test('refuses the administrator routes to a relative', async () => {
  const store = memoryStore();
  const answers = await Promise.all([
    callWorker(store, 'GET', '/api/sugestoes'),
    callWorker(store, 'DELETE', '/api/sugestoes/abc'),
    callWorker(store, 'GET', '/api/anexos/abc'),
  ]);
  expect(answers.map(({ response }) => response.status)).toStrictEqual(
    answers.map(() => HttpStatus.UNAUTHORIZED),
  );
});

test('answers an unknown route of the administrator with not found', async () => {
  const store = memoryStore();
  const answers = await Promise.all([
    callWorker(store, 'GET', '/api/other', { email: ADMINISTRATOR_EMAIL }),
    callWorker(store, 'PUT', '/api/sugestoes/abc', { email: ADMINISTRATOR_EMAIL }),
    callWorker(store, 'DELETE', '/api/sugestoes', { email: ADMINISTRATOR_EMAIL }),
  ]);
  expect(answers.map(({ response }) => response.status)).toStrictEqual(
    answers.map(() => HttpStatus.NOT_FOUND),
  );
  expect(answers.at(0)?.body).toStrictEqual({ error: copy.text.notFound, ok: false });
});
