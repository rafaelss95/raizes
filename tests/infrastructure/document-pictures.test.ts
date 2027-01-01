import { expect, test } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { DocumentAccess } from '#source/client/family/document-access';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { askSite, linkedStore } from '#tests/support/member-site';
import { memoryStore } from '#tests/support/memory-store';
import { ADDED_DOCUMENT_ID, jpegPicture, writtenDocument } from '#tests/support/sample-proposal';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  listAt,
  RELATIVE_EMAIL,
  sendJson,
} from '#tests/support/worker-calls';

const CHANGE_ID = '00000001';
const CHANGES_PATH = '/api/tree-changes';
const GUEST_EMAIL = 'guest@example.test';
const LARGEST_BYTE_COUNT = 8_000_000;
const PICTURE_PATH = `/api/document-pictures/${ADDED_DOCUMENT_ID}/0`;
const reserved = { ...writtenDocument, isReserved: true, ownerIds: ['child'], people: ['child'] };

async function addDocument(
  store: MemoryStore,
  document: object = reserved,
  email = ADMINISTRATOR_EMAIL,
): Promise<WorkerAnswer> {
  await sendPicture(store);
  return sendJson(store, 'POST', CHANGES_PATH, {
    change: { document, kind: ChangeKind.DOCUMENT },
    email,
    id: CHANGE_ID,
    suggestionId: '',
  });
}

async function pictureStatus(store: MemoryStore, email = RELATIVE_EMAIL): Promise<number> {
  const { response } = await callWorker(store, 'GET', PICTURE_PATH, { email });
  return response.status;
}

function sendPicture(
  store: MemoryStore,
  { bytes = jpegPicture, email = ADMINISTRATOR_EMAIL, kind = 'image/jpeg' }: SentPicture = {},
): Promise<WorkerAnswer> {
  return callWorker(store, 'PUT', PICTURE_PATH, {
    body: bytes.buffer,
    email,
    headers: { 'content-type': kind },
  });
}

async function shownDocument(store: MemoryStore, email = RELATIVE_EMAIL): Promise<unknown> {
  const { body } = await askSite(store, CHANGES_PATH, { email });
  return valueAt(valueAt(listAt(body, 'entries').at(0), 'change'), 'document');
}

test('opens a reserved picture only for the owner and who is in it', async () => {
  const cited = linkedStore('child');
  const outside = linkedStore('aunt');
  await Promise.all([addDocument(cited), addDocument(outside)]);
  await expect(pictureStatus(cited)).resolves.toBe(HttpStatus.SUCCESS);
  await expect(pictureStatus(outside)).resolves.toBe(HttpStatus.NOT_FOUND);
  await expect(pictureStatus(outside, ADMINISTRATOR_EMAIL)).resolves.toBe(HttpStatus.SUCCESS);
});

test('sends a reserved document with a lock, and nothing of what it says', async () => {
  const store = linkedStore('aunt');
  await addDocument(store);
  const locked = await shownDocument(store);
  expect(locked).toMatchObject({
    access: DocumentAccess.LOCKED,
    id: ADDED_DOCUMENT_ID,
    passages: [],
  });
  expect(JSON.stringify(locked)).not.toMatch(/Nico|Rita|1931, |Shelf/u);
  await expect(shownDocument(store, ADMINISTRATOR_EMAIL)).resolves.toMatchObject({
    title: writtenDocument.title,
  });
});

test('opens to the family, and closes again, by the choice of the owner', async () => {
  const store = linkedStore('aunt');
  await addDocument(store);
  const levels = [
    { isReserved: false, status: HttpStatus.SUCCESS },
    { isReserved: true, status: HttpStatus.NOT_FOUND },
  ];
  for (const { isReserved, status } of levels) {
    const { response } = await sendJson(store, 'PUT', `/api/documents/${ADDED_DOCUMENT_ID}`, {
      email: ADMINISTRATOR_EMAIL,
      isReserved,
    });
    expect(response.status).toBe(HttpStatus.SUCCESS);
    await expect(pictureStatus(store)).resolves.toBe(status);
  }
});

test('hides the picture of a document that was undone', async () => {
  const store = linkedStore('child');
  await addDocument(store);
  await sendJson(store, 'PATCH', `${CHANGES_PATH}/${CHANGE_ID}`, {
    email: ADMINISTRATOR_EMAIL,
    isUndone: true,
  });
  await expect(pictureStatus(store)).resolves.toBe(HttpStatus.NOT_FOUND);
});

test('keeps a correction of a reserved document from everyone else', async () => {
  const store = linkedStore('aunt');
  await addDocument(store);
  await sendJson(store, 'POST', CHANGES_PATH, {
    change: {
      base: writtenDocument.modernText,
      documentId: ADDED_DOCUMENT_ID,
      kind: ChangeKind.TEXT,
      part: 'summary',
      text: 'Closed words',
      title: 'Baptism',
    },
    email: ADMINISTRATOR_EMAIL,
    id: '00000002',
    suggestionId: '',
  });
  const { text } = await askSite(store, CHANGES_PATH);
  expect(text).not.toContain('Closed words');
});

test('gives a guest nothing', async () => {
  const store = memoryStore();
  store.entries.set(`acesso:${GUEST_EMAIL}`, {
    text: JSON.stringify({ expiresAt: null, profile: AccessProfile.GUEST }),
  });
  await addDocument(store, { ...writtenDocument, isReserved: false });
  await expect(pictureStatus(store, GUEST_EMAIL)).resolves.toBe(HttpStatus.FORBIDDEN);
});

test('takes a document and a picture only from the owner', async () => {
  const store = linkedStore('child', AccessProfile.ADMINISTRATOR);
  const picture = await sendPicture(store, { email: RELATIVE_EMAIL });
  const document = await addDocument(store, reserved, RELATIVE_EMAIL);
  for (const { body, response } of [picture, document]) {
    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(valueAt(body, 'error')).toBe(copy.access.ownerOnly);
  }
});

test('refuses what is not a picture, or is too large', async () => {
  const store = memoryStore();
  const wrongKind = await sendPicture(store, { kind: 'image/svg+xml' });
  const falseKind = await sendPicture(store, { kind: 'image/webp' });
  const large = await sendPicture(store, { bytes: new Uint8Array(LARGEST_BYTE_COUNT + 1) });
  const declared = await callWorker(store, 'PUT', PICTURE_PATH, {
    body: jpegPicture.buffer,
    email: ADMINISTRATOR_EMAIL,
    headers: { 'content-length': String(LARGEST_BYTE_COUNT + 1), 'content-type': 'image/jpeg' },
  });
  expect(wrongKind.response.status).toBe(HttpStatus.WRONG_KIND);
  expect(falseKind.response.status).toBe(HttpStatus.WRONG_KIND);
  expect(large.response.status).toBe(HttpStatus.TOO_LARGE);
  expect(declared.response.status).toBe(HttpStatus.TOO_LARGE);
});

test.each([
  ['DELETE', PICTURE_PATH],
  ['GET', '/api/document-pictures/letter/0'],
])('knows no %s %s', async (method, path) => {
  const { response } = await callWorker(memoryStore(), method, path, {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
});

type SentPicture = { bytes?: Uint8Array<ArrayBuffer>; email?: string; kind?: string };
