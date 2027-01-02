import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { copy, hypothesisPersonText, messageTooLongText } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  listAt,
  RELATIVE_EMAIL,
  review,
  sendSuggestion,
  storedRecord,
} from '#tests/support/worker-calls';

const DOCUMENT_LINE_COUNT = 300;
const FIRST_MOMENT = new Date('2026-12-01T10:00:00.000Z');
const MAXIMUM_MESSAGE_LENGTH = 2000;
const MAXIMUM_SUGGESTION_COUNT = 10;
const MAXIMUM_NOTE_LENGTH = 1000;
const NOTE = 'note';
const SUGGESTION_ID_LENGTH = 8;

beforeEach(() => {
  vi.useFakeTimers({ now: FIRST_MOMENT, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

async function sentStatuses(
  store: MemoryStore,
  count: number,
  messages: ReadonlyArray<string> = [],
  sentCount = 0,
): Promise<ReadonlyArray<number>> {
  if (sentCount >= count) {
    return [];
  }
  vi.setSystemTime(new Date(FIRST_MOMENT.getTime() + sentCount));
  const { response } = await sendSuggestion(store, { mensagem: messages[sentCount] ?? NOTE });
  return [response.status, await sentStatuses(store, count, messages, sentCount + 1)].flat();
}

test('stores a general suggestion with its defaults', async () => {
  const store = memoryStore();
  const { body, response } = await sendSuggestion(store, { mensagem: ` ${NOTE}\u0007 ` });
  const id = String(valueAt(body, 'id'));
  expect(response.status).toBe(HttpStatus.SUCCESS);
  expect(id).toHaveLength(SUGGESTION_ID_LENGTH);
  expect([...store.entries.keys()]).toContain(`sugestao:${FIRST_MOMENT.toISOString()}:${id}`);
  expect(storedRecord(store, NOTE)).toStrictEqual({
    arquivos: [],
    autor: copy.text.defaultAuthor,
    criadoEm: FIRST_MOMENT.toISOString(),
    id,
    mensagem: NOTE,
    pessoaId: '',
    pessoaNome: copy.text.defaultPerson,
    remetente: RELATIVE_EMAIL,
    status: 'pendente',
    tipo: 'geral',
  });
});

test('stores what the form sends about a person and its files', async () => {
  const store = memoryStore();
  const fileId = '123e4567-e89b-42d3-a456-426614174000';
  await sendSuggestion(store, {
    arquivos: [
      { id: fileId, nome: 'file.pdf', tamanho: 12, tipo: 'application/pdf' },
      { id: 'wrong' },
      { id: fileId, tamanho: '7' },
    ],
    autor: 'Author',
    mensagem: NOTE,
    pessoaId: 'person-1',
    pessoaNome: 'Person',
    tipo: 'pessoa',
  });
  expect(storedRecord(store, NOTE)).toMatchObject({
    arquivos: [
      { id: fileId, nome: 'file.pdf', tamanho: 12, tipo: 'application/pdf' },
      { id: fileId, nome: '', tamanho: 7, tipo: '' },
    ],
    autor: 'Author',
    pessoaId: 'person-1',
    pessoaNome: 'Person',
    tipo: 'pessoa',
  });
});

test('stores the approval of a hypothesis without a message', async () => {
  const store = memoryStore();
  await sendSuggestion(store, {
    acao: 'aprovar',
    hipoteseId: 'h1',
    hipoteseTitulo: 'Title',
    tipo: 'hipotese',
  });
  expect(storedRecord(store, 'hipotese')).toMatchObject({
    acao: 'aprovar',
    acaoTexto: copy.text.actionApprove,
    hipoteseId: 'h1',
    hipoteseTitulo: 'Title',
    mensagem: copy.text.actionApprove,
    pessoaNome: hypothesisPersonText('Title'),
    tipo: 'hipotese',
  });
});

test('stores the new text of a document, longer than a common message', async () => {
  const store = memoryStore();
  const text = 'First line\n'.repeat(DOCUMENT_LINE_COUNT).trim();
  const sent = {
    documentoId: 'book',
    documentoTexto: 'summary',
    mensagem: text,
    tipo: 'documento',
  };
  await sendSuggestion(store, sent);
  expect(storedRecord(store, 'documento')).toMatchObject(sent);
});

test.each([{ documentoId: '' }, { documentoTexto: 'other' }])(
  'refuses the text of a document with %j',
  async (change) => {
    const sent = { documentoId: 'book', documentoTexto: 'summary', mensagem: NOTE };
    const { response } = await sendSuggestion(memoryStore(), {
      ...sent,
      tipo: 'documento',
      ...change,
    });
    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
  },
);

test('refuses a suggestion that misses a part', async () => {
  const store = memoryStore();
  const answers = await Promise.all([
    callWorker(store, 'POST', '/api/sugestoes', { body: 'not json' }),
    sendSuggestion(store, { mensagem: '' }),
    sendSuggestion(store, { mensagem: 'x'.repeat(MAXIMUM_MESSAGE_LENGTH + 1) }),
    sendSuggestion(store, { acao: 'other', hipoteseTitulo: 'Title', tipo: 'hipotese' }),
    sendSuggestion(store, { acao: 'ajuste', tipo: 'hipotese' }),
    sendSuggestion(store, { acao: 'ajuste', hipoteseTitulo: 'Title', tipo: 'hipotese' }),
    sendSuggestion(store, { mensagem: NOTE, tipo: ' hipotese ' }),
  ]);
  expect(answers.map(({ body }) => valueAt(body, 'error'))).toStrictEqual([
    copy.text.invalidSubmission,
    copy.text.messageMissing,
    messageTooLongText(MAXIMUM_MESSAGE_LENGTH),
    copy.text.chooseHypothesisAction,
    copy.text.hypothesisNotIdentified,
    copy.text.hypothesisDetailsMissing,
    copy.text.chooseHypothesisAction,
  ]);
  expect(answers.map(({ response }) => response.status)).toStrictEqual(
    answers.map(() => HttpStatus.BAD_REQUEST),
  );
  expect(changedKeys(store)).toStrictEqual([]);
});

test('refuses the eleventh suggestion of one origin in ten minutes', async () => {
  const store = memoryStore();
  const statuses = await sentStatuses(store, MAXIMUM_SUGGESTION_COUNT + 1);
  expect(statuses.indexOf(HttpStatus.TOO_MANY_REQUESTS)).toBe(MAXIMUM_SUGGESTION_COUNT);
  expect(statuses.at(0)).toBe(HttpStatus.SUCCESS);
});

test('lists the suggestions for the administrator, the newest first', async () => {
  const store = memoryStore();
  const messages = ['first', 'second', 'third'];
  await sentStatuses(store, messages.length, messages);
  store.entries.set('sugestao:broken', { text: 'not json' });
  store.entries.set('sugestao:empty', { text: '{}' });
  const { body } = await callWorker(store, 'GET', '/api/sugestoes', { email: ADMINISTRATOR_EMAIL });
  const suggestions = listAt(body, 'sugestoes');
  const [newest] = suggestions;
  expect(valueAt(body, 'total')).toBe(messages.length);
  expect(suggestions.map((suggestion) => valueAt(suggestion, 'mensagem'))).toStrictEqual(
    messages.toReversed(),
  );
  expect(valueAt(newest, 'chave')).toMatch(/^sugestao:2026/u);
});

test('keeps each answer to a suggestion and shows the last one as its status', async () => {
  const store = memoryStore();
  const id = await sentId(store);
  const statuses = ['aguardando', 'aprovada', 'incluida', 'recusada', 'pendente'];
  const shown = await reviewedStatuses(store, id, statuses);
  const { body } = await callWorker(store, 'GET', '/api/sugestoes', { email: ADMINISTRATOR_EMAIL });
  const [listed] = listAt(body, 'sugestoes');
  expect(shown).toStrictEqual(statuses);
  expect(listAt(listed, 'andamento').map((event) => valueAt(event, 'kind'))).toStrictEqual([
    'question',
    'approved',
    'added',
    'refused',
    'reopened',
  ]);
});

test('refuses an answer without a known status or a question without a text', async () => {
  const store = memoryStore();
  const id = await sentId(store);
  const answers = await Promise.all([
    review(store, id, { status: 'done' }),
    review(store, id, { status: 'revisada' }),
    review(store, id, { status: 'aguardando' }),
    review(store, id, { mensagem: 'x'.repeat(MAXIMUM_NOTE_LENGTH + 1), status: 'aprovada' }),
  ]);
  expect(answers.map(({ body }) => valueAt(body, 'error'))).toStrictEqual([
    copy.text.invalidSubmission,
    copy.text.invalidSubmission,
    copy.text.questionMissing,
    messageTooLongText(MAXIMUM_NOTE_LENGTH),
  ]);
});

test('deletes a suggestion with its files', async () => {
  const store = memoryStore();
  const fileId = '123e4567-e89b-42d3-a456-426614174000';
  store.entries.set(`anexo:${fileId}`, { text: 'file' });
  const sent = await sendSuggestion(store, { arquivos: [{ id: fileId }], mensagem: NOTE });
  const id = String(valueAt(sent.body, 'id'));
  await review(store, id, { status: 'aprovada' });
  const { body } = await callWorker(store, 'DELETE', `/api/sugestoes/${id}`, {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(body).toStrictEqual({ apagada: id, ok: true });
  expect(changedKeys(store)).toStrictEqual([]);
});

test('keeps a file that another suggestion still uses', async () => {
  const store = memoryStore();
  const fileId = '123e4567-e89b-42d3-a456-426614174000';
  const fileKey = `anexo:${fileId}`;
  store.entries.set(fileKey, { text: 'file' });
  const sent = { arquivos: [{ id: fileId }], mensagem: NOTE };
  const first = await sendSuggestion(store, sent);
  const second = await sendSuggestion(store, sent);
  const remove = (body: unknown): ReturnType<typeof callWorker> =>
    callWorker(store, 'DELETE', `/api/sugestoes/${String(valueAt(body, 'id'))}`, {
      email: ADMINISTRATOR_EMAIL,
    });
  await remove(first.body);
  expect(store.entries.has(fileKey)).toBe(true);
  await remove(second.body);
  expect(store.entries.has(fileKey)).toBe(false);
});

test('answers not found for a suggestion that does not exist', async () => {
  const { body, response } = await callWorker(memoryStore(), 'DELETE', '/api/sugestoes/missing', {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
  expect(valueAt(body, 'error')).toBe(copy.text.suggestionNotFound);
});

function changedKeys(store: MemoryStore): ReadonlyArray<string> {
  return [...store.entries.keys()].filter(
    (key) => !/^(?:acesso|key-change|key-summary|rl):/u.test(key),
  );
}

async function reviewedStatuses(
  store: MemoryStore,
  id: string,
  statuses: ReadonlyArray<string>,
): Promise<ReadonlyArray<unknown>> {
  const [status, ...others] = statuses;
  if (status == null) {
    return [];
  }
  vi.setSystemTime(new Date(Date.now() + 1));
  const { body } = await review(store, id, { mensagem: NOTE, status });
  const shown = valueAt(valueAt(body, 'sugestao'), 'status');
  return [shown, ...(await reviewedStatuses(store, id, others))];
}

async function sentId(store: MemoryStore): Promise<string> {
  const { body } = await sendSuggestion(store, { mensagem: NOTE });
  return String(valueAt(body, 'id'));
}
