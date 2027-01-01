import { expect, test } from 'vitest';
import { copy, fileTooLargeText } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, callWorker } from '#tests/support/worker-calls';

const FILE_TEXT = 'file';
const MAXIMUM_MEGABYTE_COUNT = 10;

test('stores a file with its name and kind, and gives it back to the administrator', async () => {
  const store = memoryStore();
  const sent = await callWorker(store, 'POST', '/api/anexos', {
    body: FILE_TEXT,
    headers: {
      'content-length': String(FILE_TEXT.length),
      'content-type': 'Image/PNG; charset=binary',
      'x-nome': encodeURIComponent('photo 1.png'),
    },
  });
  const id = String(valueAt(sent.body, 'id'));
  const { response, text } = await callWorker(store, 'GET', `/api/anexos/${id}`, {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(sent.body).toStrictEqual({ id, ok: true });
  expect(text).toBe(FILE_TEXT);
  expect(response.headers.get('content-type')).toBe('image/png');
  expect(response.headers.get('content-disposition')).toBe(
    "attachment; filename*=UTF-8''photo%201.png",
  );
});

test('names a file without a readable name with the default one', async () => {
  const store = memoryStore();
  await callWorker(store, 'POST', '/api/anexos', {
    body: FILE_TEXT,
    headers: { 'content-length': '4', 'content-type': 'application/pdf', 'x-nome': '%E0%A4%A' },
  });
  const entry = [...store.entries.values()].find(({ options }) => options?.metadata != null);
  expect(entry?.options?.metadata?.nome).toBe(copy.text.defaultFileName);
});

test('sends a file stored without details as a download of any kind', async () => {
  const store = memoryStore();
  store.entries.set('anexo:abc', { text: FILE_TEXT });
  const { response } = await callWorker(store, 'GET', '/api/anexos/abc', {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(response.headers.get('content-type')).toBe('application/octet-stream');
});

test('refuses a file of another kind, an empty one, and one over the limit', async () => {
  const store = memoryStore();
  const answers = await Promise.all([
    callWorker(store, 'POST', '/api/anexos', {
      body: FILE_TEXT,
      headers: { 'content-length': '4', 'content-type': 'text/html' },
    }),
    callWorker(store, 'POST', '/api/anexos', { headers: { 'content-type': 'image/png' } }),
    callWorker(store, 'POST', '/api/anexos', {
      body: FILE_TEXT,
      headers: { 'content-length': '10485761', 'content-type': 'image/png' },
    }),
  ]);
  expect(answers.map(({ response }) => response.status)).toStrictEqual([
    HttpStatus.WRONG_KIND,
    HttpStatus.BAD_REQUEST,
    HttpStatus.TOO_LARGE,
  ]);
  expect(answers.map(({ body }) => valueAt(body, 'error'))).toStrictEqual([
    copy.text.wrongFileKind,
    copy.text.emptyFile,
    fileTooLargeText(MAXIMUM_MEGABYTE_COUNT),
  ]);
});

test('answers not found for a file that does not exist', async () => {
  const { body, response } = await callWorker(memoryStore(), 'GET', '/api/anexos/missing', {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
  expect(valueAt(body, 'error')).toBe(copy.text.fileNotFound);
});
