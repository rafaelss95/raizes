import { expect, test } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { memoryStore } from '#tests/support/memory-store';
import { photoJpeg, plainJpeg } from '#tests/support/photo-jpeg';
import { ADMINISTRATOR_EMAIL, callWorker, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const GUEST_EMAIL = 'guest@example.test';
const LARGEST_BYTE_COUNT = 400_000;
const PHOTOS_PATH = '/api/person-photos';
const OTHER_PATH = `${PHOTOS_PATH}/uncle`;
const OWN_PATH = `${PHOTOS_PATH}/aunt`;
const UPLOAD_LIMIT = 40;

function familyStore(): MemoryStore {
  const store = memoryStore();
  store.entries.set(`acesso-pessoa:${RELATIVE_EMAIL}`, { text: 'aunt' });
  store.entries.set(`acesso:${GUEST_EMAIL}`, {
    text: JSON.stringify({ expiresAt: null, profile: AccessProfile.GUEST }),
  });
  store.entries.set(`acesso-pessoa:${GUEST_EMAIL}`, { text: 'aunt' });
  return store;
}

function sendPhoto(
  store: MemoryStore,
  path: string,
  { bytes = photoJpeg(), email = RELATIVE_EMAIL, kind = 'image/jpeg' }: SentPhoto = {},
): Promise<WorkerAnswer> {
  return callWorker(store, 'PUT', path, {
    body: bytes.buffer,
    email,
    headers: { 'content-type': kind },
  });
}

function storedBytes(store: MemoryStore, personId: string): Uint8Array | null {
  const bytes = store.entries.get(`person-photo:${personId}`)?.bytes;
  return bytes == null ? null : new Uint8Array(bytes);
}

test('keeps the photo that a person sends of themselves, without where it was taken', async () => {
  const store = familyStore();
  const { body, response } = await sendPhoto(store, OWN_PATH);
  const version = valueAt(body, 'version');
  expect(response.status).toBe(HttpStatus.SUCCESS);
  expect(storedBytes(store, 'aunt')).toStrictEqual(plainJpeg());
  const list = await callWorker(store, 'GET', PHOTOS_PATH);
  expect(list.body).toMatchObject({ photos: [{ personId: 'aunt', version }] });
  const current = await callWorker(store, 'GET', `${OWN_PATH}?version=${String(version)}`);
  expect(current.response.headers.get('content-type')).toBe('image/jpeg');
  expect(current.response.headers.get('cache-control')).toBe('private, max-age=604800, immutable');
  const old = await callWorker(store, 'GET', `${OWN_PATH}?version=old`);
  expect(old.response.headers.get('cache-control')).toBe('no-store');
});

test('refuses a photo of someone else, to put and to remove', async () => {
  const store = familyStore();
  await sendPhoto(store, OTHER_PATH, { email: ADMINISTRATOR_EMAIL });
  const before = storedBytes(store, 'uncle');
  const sent = await sendPhoto(store, OTHER_PATH);
  const removed = await callWorker(store, 'DELETE', OTHER_PATH);
  for (const { body, response } of [sent, removed]) {
    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(valueAt(body, 'error')).toBe(copy.text.photoOfAnother);
  }
  expect(before).not.toBeNull();
  expect(storedBytes(store, 'uncle')).toStrictEqual(before);
});

test('refuses every photo from who is not linked to a person', async () => {
  const store = memoryStore();
  const sent = await sendPhoto(store, OWN_PATH);
  expect(sent.response.status).toBe(HttpStatus.FORBIDDEN);
  expect(storedBytes(store, 'aunt')).toBeNull();
});

test('lets the administrator put and remove the photo of anyone', async () => {
  const store = familyStore();
  const sent = await sendPhoto(store, OTHER_PATH, { email: ADMINISTRATOR_EMAIL });
  expect(sent.response.status).toBe(HttpStatus.SUCCESS);
  const removed = await callWorker(store, 'DELETE', OTHER_PATH, { email: ADMINISTRATOR_EMAIL });
  expect(removed.response.status).toBe(HttpStatus.SUCCESS);
  expect(storedBytes(store, 'uncle')).toBeNull();
});

test('lets a person remove their own photo', async () => {
  const store = familyStore();
  await sendPhoto(store, OWN_PATH);
  await callWorker(store, 'DELETE', OWN_PATH);
  const list = await callWorker(store, 'GET', PHOTOS_PATH);
  const gone = await callWorker(store, 'GET', OWN_PATH);
  expect(list.body).toMatchObject({ photos: [] });
  expect(gone.response.status).toBe(HttpStatus.NOT_FOUND);
});

test('shows a guest every photo and lets them change none', async () => {
  const store = familyStore();
  await sendPhoto(store, OWN_PATH);
  const before = storedBytes(store, 'aunt');
  const list = await callWorker(store, 'GET', PHOTOS_PATH, { email: GUEST_EMAIL });
  const shown = await callWorker(store, 'GET', OWN_PATH, { email: GUEST_EMAIL });
  expect(list.body).toMatchObject({ photos: [{ personId: 'aunt' }] });
  expect(shown.response.ok).toBe(true);
  const refused = await Promise.all([
    callWorker(store, 'DELETE', OWN_PATH, { email: GUEST_EMAIL }),
    sendPhoto(store, OWN_PATH, { email: GUEST_EMAIL }),
  ]);
  for (const { response } of refused) {
    expect(response.status).toBe(HttpStatus.FORBIDDEN);
  }
  expect(storedBytes(store, 'aunt')).toStrictEqual(before);
});

test('refuses what is not a photo, or is too large', async () => {
  const store = familyStore();
  const text = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
  const large = new Uint8Array(LARGEST_BYTE_COUNT + 1);
  const wrongKind = await sendPhoto(store, OWN_PATH, { kind: 'image/svg+xml' });
  const falseKind = await sendPhoto(store, OWN_PATH, { bytes: text });
  const tooLarge = await sendPhoto(store, OWN_PATH, { bytes: large });
  const declared = await callWorker(store, 'PUT', OWN_PATH, {
    body: photoJpeg().buffer,
    headers: { 'content-length': String(large.length), 'content-type': 'image/jpeg' },
  });
  expect(wrongKind.response.status).toBe(HttpStatus.WRONG_KIND);
  expect(falseKind.response.status).toBe(HttpStatus.WRONG_KIND);
  expect(tooLarge.response.status).toBe(HttpStatus.TOO_LARGE);
  expect(declared.response.status).toBe(HttpStatus.TOO_LARGE);
  expect(storedBytes(store, 'aunt')).toBeNull();
});

test.each([
  ['GET', `${PHOTOS_PATH}/a%20b`],
  ['GET', `${PHOTOS_PATH}/aunt/more`],
  ['PUT', PHOTOS_PATH],
  ['DELETE', PHOTOS_PATH],
  ['POST', OWN_PATH],
])('knows no %s %s', async (method, path) => {
  const { response } = await callWorker(familyStore(), method, path, {
    email: ADMINISTRATOR_EMAIL,
  });
  expect(response.status).toBe(HttpStatus.NOT_FOUND);
});

test('stops who sends photos without end', async () => {
  const store = familyStore();
  for (let count = 0; count < UPLOAD_LIMIT; count += 1) {
    await sendPhoto(store, OWN_PATH);
  }
  const { response } = await sendPhoto(store, OWN_PATH);
  expect(response.status).toBe(HttpStatus.TOO_MANY_REQUESTS);
});

type SentPhoto = { bytes?: Uint8Array<ArrayBuffer>; email?: string; kind?: string };
