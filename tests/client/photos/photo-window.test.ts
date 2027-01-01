import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import type { MemoryStore } from '#tests/support/memory-store';
import { setAccessRole } from '#source/client/access/access-role';
import { pageAction } from '#source/client/app/page-actions';
import { hasPhoto, setPhotos } from '#source/client/photos/person-photos';
import { photoTexts } from '#source/client/texts/photo-texts';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { FakePhoto } from '#tests/client/controls/fakes/fake-photo';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { photoJpeg } from '#tests/support/photo-jpeg';
import { sceneFamily } from '#tests/support/scene-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const PUBLISHED_HOST = 'tree.example.test';
const file = new File(['picture'], 'face.jpg', { type: 'image/jpeg' });

class DecodedPhoto extends FakePhoto {
  static isBroken = false;
  naturalHeight = 1000;
  naturalWidth = 2000;

  async decode(): Promise<void> {
    await Promise.resolve();
    if (DecodedPhoto.isBroken) {
      throw new TypeError('The picture is broken.');
    }
  }
}

beforeEach(() => {
  DecodedPhoto.isBroken = false;
  setPhotos([]);
  setAccessRole(roleAs(AccessProfile.FAMILY));
});

afterEach(() => {
  setPhotos([]);
  setAccessRole(roleAs(AccessProfile.FAMILY));
});

async function openAs(
  email: string,
  personId: string,
  store = linkedStore(),
): Promise<MemoryStore> {
  openWholePage({ hostname: PUBLISHED_HOST, linkedPersonId: 'child' });
  await settledAnswers();
  vi.stubGlobal('Image', DecodedPhoto);
  FakeCanvas.picture = new Blob([photoJpeg()], { type: 'image/jpeg' });
  serveWorker(email, store);
  pageAction('openPhoto')(personId);
  await settledAnswers();
  return store;
}

function linkedStore(): MemoryStore {
  const store = memoryStore();
  store.entries.set(`acesso-pessoa:${RELATIVE_EMAIL}`, { text: 'child' });
  return store;
}

async function chooseFile(): Promise<void> {
  const field = controlOf('photo-file');
  field.files = [file];
  field.fire('change');
  await settledAnswers();
  if (!DecodedPhoto.isBroken) {
    Object.assign(controlOf('photo-stage'), {
      clientWidth: 200,
      setPointerCapture: vi.fn<() => void>(),
    });
  }
}

async function press(look: ElementLook): Promise<void> {
  controlLike(look).fire('click');
  await settledAnswers();
}

function pictureStyle(): Record<string, string> {
  return controlLike({ inside: 'photo-stage', role: 'img' }).style;
}

test('puts and removes the photo of the reader', async () => {
  const store = await openAs(RELATIVE_EMAIL, 'child');
  expect(controlOf('photo-status').textContent).toBe(photoTexts.privacy);
  await chooseFile();
  await press({ data: { save: anyValue } });
  expect(hasPhoto('child')).toBe(true);
  expect(store.entries.has('person-photo:child')).toBe(true);
  expect(controlOf('photo-modal').hidden).toBe(true);
  expect(controlsLike({ inside: 'world', part: 'person-photo' })).not.toHaveLength(0);
  pageAction('openPhoto')('child');
  await press({ data: { askRemoval: anyValue } });
  expect(hasPhoto('child')).toBe(true);
  await press({ data: { cancel: anyValue } });
  await press({ data: { askRemoval: anyValue } });
  await press({ data: { remove: anyValue } });
  expect(hasPhoto('child')).toBe(false);
  expect(store.entries.has('person-photo:child')).toBe(false);
});

test('draws a reopened window again when the photo arrives', async () => {
  await openAs(RELATIVE_EMAIL, 'child');
  await chooseFile();
  controlLike({ data: { save: anyValue } }).fire('click');
  pageAction('openPhoto')('child');
  expect(controlsLike({ data: { askRemoval: anyValue } })).toHaveLength(0);
  await settledAnswers();
  expect(hasPhoto('child')).toBe(true);
  expect(controlsLike({ data: { askRemoval: anyValue } })).toHaveLength(1);
});

test('opens nothing to change for someone else', async () => {
  await openAs(RELATIVE_EMAIL, 'aunt');
  expect(controlOf('photo-modal').hidden).toBe(true);
});

test('shows the photo of someone else without the buttons', async () => {
  await openAs(RELATIVE_EMAIL, 'child');
  setPhotos([{ personId: 'aunt', version: 'first' }]);
  pageAction('openPhoto')('aunt');
  await settledAnswers();
  expect(controlOf('photo-modal').hidden).toBe(false);
  expect(controlsLike({ inside: 'photo-body', part: 'person-photo' })).toHaveLength(1);
  expect(controlsLike({ data: { element: 'photo-file' } })).toHaveLength(0);
  expect(controlsLike({ data: { askRemoval: anyValue } })).toHaveLength(0);
});

test('lets the administrator put the photo of anyone', async () => {
  const store = await openAs(ADMINISTRATOR_EMAIL, 'aunt');
  await chooseFile();
  await press({ data: { save: anyValue } });
  expect(store.entries.has('person-photo:aunt')).toBe(true);
});

test('keeps the window open and says why when the server refuses', async () => {
  await openAs(RELATIVE_EMAIL, 'child', memoryStore());
  await chooseFile();
  await press({ data: { save: anyValue } });
  expect(controlOf('photo-modal').hidden).toBe(false);
  expect(controlOf('photo-status').textContent).toBe(copy.text.photoOfAnother);
  expect(hasPhoto('child')).toBe(false);
});

test('says when a file is not a picture', async () => {
  DecodedPhoto.isBroken = true;
  await openAs(RELATIVE_EMAIL, 'child');
  await chooseFile();
  expect(controlOf('photo-status').textContent).toBe(photoTexts.unreadable);
  expect(controlsLike({ data: { save: anyValue } })).toHaveLength(0);
});

test('says when the device cannot make the photo', async () => {
  await openAs(RELATIVE_EMAIL, 'child');
  FakeCanvas.picture = null;
  await chooseFile();
  await press({ data: { save: anyValue } });
  expect(controlOf('photo-status').textContent).toBe(photoTexts.unreadable);
});

test('frames the face with a finger, two fingers, the bar and the keys', async () => {
  await openAs(RELATIVE_EMAIL, 'child');
  await chooseFile();
  const stage = controlOf('photo-stage');
  expect(pictureStyle()).toMatchObject({ left: '-50%', width: '200%' });
  stage.fire('pointermove', { clientX: 90, clientY: 0, pointerId: 1 });
  expect(pictureStyle().left).toBe('-50%');
  stage.fire('pointerdown', { clientX: 0, clientY: 0, pointerId: 1 });
  stage.fire('pointermove', { clientX: 50, clientY: 0, pointerId: 1 });
  expect(pictureStyle().left).toBe('-25%');
  stage.fire('pointerdown', { clientX: 150, clientY: 0, pointerId: 2 });
  stage.fire('pointermove', { clientX: 250, clientY: 0, pointerId: 2 });
  expect(pictureStyle().width).toBe('400%');
  stage.fire('pointerup', { pointerId: 1 });
  stage.fire('pointerup', { pointerId: 2 });
  const bar = controlOf('photo-zoom');
  expect(bar.value).toBe('2');
  Object.assign(bar, { valueAsNumber: 1 });
  bar.fire('input');
  expect(pictureStyle().width).toBe('200%');
  const before = pictureStyle().left;
  stage.fire('keydown', { key: 'ArrowRight' });
  expect(pictureStyle().left).not.toBe(before);
  const after = pictureStyle().left;
  stage.fire('keydown', { key: 'a' });
  expect(pictureStyle().left).toBe(after);
  stage.fire('wheel', { deltaY: -100 });
  expect(pictureStyle().width).not.toBe('200%');
});

test('opens the photo that the camera of the sheet chose', async () => {
  await openAs(RELATIVE_EMAIL, 'child');
  pageAction('selectPerson')('child');
  const field = controlLike({ data: { element: 'photo-file' }, inside: 'person-panel' });
  Object.assign(field, { files: [file] });
  field.fire('change');
  await settledAnswers();
  expect(controlsLike({ data: { save: anyValue } })).toHaveLength(1);
  await press({ inside: 'photo-foot', tag: 'button' });
  expect(controlOf('photo-modal').hidden).toBe(true);
});

test('lets a guest see the photos and change none', async () => {
  setPhotos([{ personId: 'child', version: 'first' }]);
  openWholePage({ family: { ...sceneFamily, isGuest: true }, search: '?view=canopy&photo=child' });
  await settledAnswers();
  expect(controlsLike({ inside: 'world', part: 'person-photo' })).not.toHaveLength(0);
  expect(controlOf('photo-modal').hidden).toBe(false);
  expect(controlsLike({ data: { element: 'photo-file' } })).toHaveLength(0);
});
