import { expect, test, vi } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { loadPhotos, removePhoto, sendPhoto } from '#source/client/photos/photos-client';
import { copy } from '#source/copy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { memoryStore } from '#tests/support/memory-store';
import { photoJpeg } from '#tests/support/photo-jpeg';
import { sampleFamily } from '#tests/support/sample-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const picture = new Blob([photoJpeg()], { type: 'image/jpeg' });

test('sends, lists and removes a photo', async () => {
  showControlsPage();
  setFamily(sampleFamily);
  serveWorker(ADMINISTRATOR_EMAIL, memoryStore());
  const { photo } = await sendPhoto('aunt', picture);
  expect(photo?.personId).toBe('aunt');
  await expect(loadPhotos()).resolves.toStrictEqual([photo]);
  await expect(removePhoto('aunt')).resolves.toBeNull();
  await expect(loadPhotos()).resolves.toStrictEqual([]);
});

test('says why the server refused a photo', async () => {
  showControlsPage();
  serveWorker(RELATIVE_EMAIL, memoryStore());
  const answer = await sendPhoto('aunt', picture);
  expect(answer).toStrictEqual({ failure: copy.text.photoOfAnother, photo: null });
  await expect(removePhoto('aunt')).resolves.toBe(copy.text.photoOfAnother);
});

test('starts without photos when the network is down', async () => {
  showControlsPage();
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  await expect(loadPhotos()).resolves.toStrictEqual([]);
});
