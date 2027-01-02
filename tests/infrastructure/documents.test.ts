import { expect, test } from 'vitest';
import type { TreeChange } from '#source/client/tree-changes/change-types';
import type { MemoryStore } from '#tests/support/memory-store';
import { TextPart } from '#source/client/family/document-text';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { ReservedReach, startProfiles } from '#source/infrastructure/profile-permissions';
import { askSite, linkedStore } from '#tests/support/member-site';
import { memoryStore } from '#tests/support/memory-store';
import { LOCKED_LETTER, OPEN_LETTER } from '#tests/support/site-assets';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendSuggestion } from '#tests/support/worker-calls';

const CHANGES_PATH = '/api/tree-changes';
const CLOSED_TEXT = 'Closed words';
const DOCUMENTS_PATH = '/api/documents';
const LETTER_PATH = `${DOCUMENTS_PATH}/letter`;
const LETTER_PICTURE = '/documents/doc-02.webp';
const OPEN_TEXT = 'Open words';
const RECORD_PICTURE = '/documents/doc-90.webp';
const owner = { email: ADMINISTRATOR_EMAIL };

function correction(documentId: string, text: string): TreeChange {
  return {
    base: 'Old words',
    documentId,
    kind: ChangeKind.TEXT,
    part: TextPart.SUMMARY,
    text,
    title: 'Letter',
  };
}

async function reserveLetter(store: MemoryStore, isReserved = true): Promise<number> {
  const { response } = await askSite(store, LETTER_PATH, {
    ...owner,
    body: { isReserved },
    method: 'PUT',
  });
  return response.status;
}

async function pictureStatus(store: MemoryStore, path: string, email?: string): Promise<number> {
  const { response } = await askSite(store, path, email == null ? {} : { email });
  return response.status;
}

test('opens a reserved document only for the owner and who is in it', async () => {
  const outside = await askSite(linkedStore('aunt'), DOCUMENTS_PATH);
  const cited = await askSite(linkedStore('child'), DOCUMENTS_PATH);
  const all = await askSite(memoryStore(), DOCUMENTS_PATH, owner);
  expect(outside.body).toMatchObject({
    documents: [],
    lockedIds: ['record'],
    reservedIds: ['record'],
  });
  for (const { body } of [cited, all]) {
    expect(body).toMatchObject({ documents: [{ title: 'Secret' }], lockedIds: [] });
  }
});

test('keeps the picture of a reserved document from everyone else', async () => {
  const closed = [
    linkedStore('aunt'),
    linkedStore('aunt', AccessProfile.ADMINISTRATOR),
    memoryStore(),
  ];
  const statuses = await Promise.all(closed.map((store) => pictureStatus(store, RECORD_PICTURE)));
  expect(new Set(statuses)).toStrictEqual(new Set([HttpStatus.NOT_FOUND]));
  await expect(pictureStatus(linkedStore('child'), RECORD_PICTURE)).resolves.toBe(
    HttpStatus.SUCCESS,
  );
  await expect(pictureStatus(memoryStore(), RECORD_PICTURE, ADMINISTRATOR_EMAIL)).resolves.toBe(
    HttpStatus.SUCCESS,
  );
  await expect(pictureStatus(memoryStore(), LETTER_PICTURE)).resolves.toBe(HttpStatus.SUCCESS);
});

test.each([
  '/access-rules.json',
  '/email-news.json',
  '/tree-watch.json',
  '/document-texts/all.jsonl',
  '/document-texts/record.json',
  '/documents/%64oc-90.webp',
  '//documents/doc-90.webp',
])('never sends the file %s', async (path) => {
  await expect(pictureStatus(memoryStore(), path, ADMINISTRATOR_EMAIL)).resolves.toBe(
    HttpStatus.NOT_FOUND,
  );
});

test('takes a document that was reserved later out of the page', async () => {
  const store = linkedStore('aunt');
  const before = await askSite(store, '/');
  await expect(reserveLetter(store)).resolves.toBe(HttpStatus.SUCCESS);
  const after = await askSite(store, '/');
  const forOwner = await askSite(store, '/', owner);
  expect(before.text).toContain(OPEN_LETTER);
  expect(after.text).toContain(LOCKED_LETTER);
  expect(after.text).not.toContain('Old letter');
  expect(forOwner.text).toContain(OPEN_LETTER);
  await expect(pictureStatus(store, LETTER_PICTURE)).resolves.toBe(HttpStatus.NOT_FOUND);
  await expect(reserveLetter(store, false)).resolves.toBe(HttpStatus.SUCCESS);
  await expect(pictureStatus(store, LETTER_PICTURE)).resolves.toBe(HttpStatus.SUCCESS);
});

test('closes to guests a document that was reserved later', async () => {
  const store = memoryStore();
  const email = 'guest@example.test';
  store.entries.set(`acesso:${email}`, { text: '{"expiresAt":null,"kind":"guest"}' });
  await expect(pictureStatus(store, LETTER_PICTURE, email)).resolves.toBe(HttpStatus.SUCCESS);
  await reserveLetter(store);
  await expect(pictureStatus(store, LETTER_PICTURE, email)).resolves.toBe(HttpStatus.NOT_FOUND);
});

test('lets only the owner change the level', async () => {
  const store = linkedStore('child', AccessProfile.ADMINISTRATOR);
  const change = { body: { isReserved: false }, method: 'PUT' };
  const refused = await askSite(store, `${DOCUMENTS_PATH}/record`, change);
  const unknown = await askSite(store, `${DOCUMENTS_PATH}/other`, { ...change, ...owner });
  const invalid = await askSite(store, LETTER_PATH, { ...change, ...owner, body: {} });
  expect(refused.response.status).toBe(HttpStatus.FORBIDDEN);
  expect(refused.text).toContain(copy.access.ownerOnly);
  expect(unknown.response.status).toBe(HttpStatus.NOT_FOUND);
  expect(invalid.response.status).toBe(HttpStatus.BAD_REQUEST);
});

test('keeps the corrected text of a reserved document from who cannot open it', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const entries = [
    { change: correction('record', CLOSED_TEXT), id: '00000001' },
    { change: correction('letter', OPEN_TEXT), id: '00000002' },
  ];
  for (const { change, id } of entries) {
    await askSite(store, CHANGES_PATH, {
      body: { change, id, suggestionId: '' },
      email: ADMINISTRATOR_EMAIL,
      method: 'POST',
    });
  }
  const outside = [await askSite(store, CHANGES_PATH), await askSite(store, '/api/tree-history')];
  for (const { text } of outside) {
    expect(text).not.toContain(CLOSED_TEXT);
  }
  const [shown] = outside;
  expect(shown?.text).toContain(OPEN_TEXT);
  store.entries.set(`acesso-pessoa:${RELATIVE_EMAIL}`, { text: 'child' });
  const { text } = await askSite(store, CHANGES_PATH);
  expect(text).toContain(CLOSED_TEXT);
});

test('corrects directly only a document of the own branch', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  const save = async (documentId: string, id: string): Promise<number> => {
    const change = correction(documentId, OPEN_TEXT);
    const { response } = await askSite(store, CHANGES_PATH, {
      body: { change, id, suggestionId: '' },
      email: RELATIVE_EMAIL,
      method: 'POST',
    });
    return response.status;
  };
  await expect(save('letter', '00000001')).resolves.toBe(HttpStatus.SUCCESS);
  await expect(save('record', '00000002')).resolves.toBe(HttpStatus.FORBIDDEN);
});

test('tells the administrator of a branch only the corrections it can open', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  for (const documentoId of ['letter', 'record']) {
    await sendSuggestion(
      store,
      {
        autor: 'Eva',
        documentoId,
        documentoTexto: TextPart.SUMMARY,
        mensagem: `About ${documentoId}`,
        pessoaNome: 'X',
        tipo: 'documento',
      },
      ADMINISTRATOR_EMAIL,
    );
  }
  const { text } = await askSite(store, '/api/sugestoes');
  expect(text).toContain('About letter');
  expect(text).not.toContain('About record');
});

test('opens the reserved documents that the profile reaches', async () => {
  const store = linkedStore('aunt', AccessProfile.ADMINISTRATOR);
  await reserveLetter(store);
  await expect(pictureStatus(store, LETTER_PICTURE)).resolves.toBe(HttpStatus.SUCCESS);
  await expect(pictureStatus(store, RECORD_PICTURE)).resolves.toBe(HttpStatus.NOT_FOUND);
  const choose = (reservedReach: ReservedReach): Promise<unknown> =>
    askSite(store, '/api/access-profiles/administrator', {
      ...owner,
      body: { ...startProfiles.administrator, reservedReach },
      method: 'PUT',
    });
  await choose(ReservedReach.CITED);
  await expect(pictureStatus(store, LETTER_PICTURE)).resolves.toBe(HttpStatus.NOT_FOUND);
  await choose(ReservedReach.ALL);
  await expect(pictureStatus(store, RECORD_PICTURE)).resolves.toBe(HttpStatus.SUCCESS);
  const { body } = await askSite(store, DOCUMENTS_PATH, owner);
  expect(body).toMatchObject({
    administratorReach: ReservedReach.ALL,
    administrators: [{ branches: [], personId: 'aunt' }],
    familyReach: ReservedReach.CITED,
  });
});
