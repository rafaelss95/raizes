import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { setAccessRole } from '#source/client/access/access-role';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { loadStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { PortraitKind } from '#source/client/family/portrait';
import { hasPhoto, setPhotos } from '#source/client/photos/person-photos';
import { startPhoto } from '#source/client/photos/photo-window';
import { photoTexts } from '#source/client/texts/photo-texts';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { recordingContext } from '#tests/client/scenes/fakes/fake-canvas';
import {
  answered,
  settled,
  settledAtOnce,
  showScreenPage,
} from '#tests/client/windows/screen-page';
import { buttonNamed, buttonsNamed, pressAndWait } from '#tests/client/windows/served-screen';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { photoJpeg } from '#tests/support/photo-jpeg';
import { withPortrait } from '#tests/support/portrait-people';
import { sceneFamily } from '#tests/support/scene-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FILE_ADDRESS = 'blob:face';
const PUBLISHED_HOST = 'tree.example.test';
const STAGE_WIDTH_IN_PIXELS = 200;
const actions = {
  render: vi.fn<(hasMoved: boolean) => void>(),
  renderPanel: vi.fn<() => void>(),
  showToast: vi.fn<(text: string) => void>(),
};
const file = new File(['picture'], 'face.jpg', { type: 'image/jpeg' });
const portrait = {
  address: 'https://example.test/painting',
  credit: 'Oil by a <painter>, 1900.',
  detail: 'City museum.',
  file: 'documents/portrait-1.webp',
  kind: PortraitKind.IMAGINED,
};
const revokeAddress = vi.fn<(address: string) => void>();

class DecodedPhoto {
  static isBroken = false;
  naturalHeight = 1000;
  naturalWidth = 2000;
  src = '';

  async decode(): Promise<void> {
    await Promise.resolve();
    if (DecodedPhoto.isBroken) {
      throw new TypeError(`The picture ${this.src} is broken.`);
    }
  }
}

async function chooseFile(): Promise<void> {
  const field = screen.getByTestId('file');
  await answered(() => {
    fireEvent.change(field, { target: { files: [] } });
    fireEvent.change(field, { target: { files: [file] } });
  });
}

function isOpen(): boolean {
  return openWindows().has(WindowName.PHOTO);
}

function linkedStore(): MemoryStore {
  const store = memoryStore();
  store.entries.set(`acesso-pessoa:${RELATIVE_EMAIL}`, { text: 'child' });
  return store;
}

async function openAs(
  email: string,
  personId: string,
  store = linkedStore(),
): Promise<MemoryStore> {
  serveWorker(email, store);
  await answered(() => pageAction('openPhoto')(personId));
  return store;
}

function pictureStyle(): CSSStyleDeclaration {
  return screen.getByTestId('crop-picture').style;
}

function showJpeg(jpeg: Blob | null): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((take) => take(jpeg));
}

beforeEach(async () => {
  vi.clearAllMocks();
  DecodedPhoto.isBroken = false;
  vi.stubGlobal('Image', DecodedPhoto);
  Object.assign(URL, { createObjectURL: () => FILE_ADDRESS, revokeObjectURL: revokeAddress });
  Object.assign(HTMLCanvasElement.prototype, { getContext: () => recordingContext([]) });
  showJpeg(new Blob([photoJpeg()], { type: 'image/jpeg' }));
  Object.assign(HTMLElement.prototype, { setPointerCapture: vi.fn<(id: number) => void>() });
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(STAGE_WIDTH_IN_PIXELS);
  showScreenPage();
  showAddress('/');
  setFamily(sceneFamily);
  viewState.rootId = 'child';
  loadStartPerson(PUBLISHED_HOST, 'child');
  setPhotos([]);
  setAccessRole(roleAs(AccessProfile.FAMILY));
  registerPageActions(actions);
  await settled(startPhoto);
});

afterEach(async () => {
  await answered(() => closeWindow(WindowName.PHOTO));
  setPhotos([]);
  setAccessRole(roleAs(AccessProfile.FAMILY));
});

test('puts and removes the photo of the reader', async () => {
  const store = await openAs(RELATIVE_EMAIL, 'child');
  expect(screen.getByTestId('status')).toHaveTextContent(photoTexts.privacy);
  expect(buttonsNamed(photoTexts.remove)).toHaveLength(0);
  await chooseFile();
  expect(screen.getByTestId('status')).toHaveTextContent(photoTexts.cropHint);
  await pressAndWait(photoTexts.send);
  expect(hasPhoto('child')).toBe(true);
  expect(store.entries.has('person-photo:child')).toBe(true);
  expect(isOpen()).toBe(false);
  expect(actions.render).toHaveBeenCalledExactlyOnceWith(false);
  expect(actions.renderPanel).toHaveBeenCalledOnce();
  expect(actions.showToast).toHaveBeenLastCalledWith(photoTexts.saved);
  await openAs(RELATIVE_EMAIL, 'child', store);
  await pressAndWait(photoTexts.remove);
  expect(hasPhoto('child')).toBe(true);
  await pressAndWait(photoTexts.cancel);
  await pressAndWait(photoTexts.remove);
  await pressAndWait(photoTexts.remove);
  expect(hasPhoto('child')).toBe(false);
  expect(store.entries.has('person-photo:child')).toBe(false);
  expect(actions.showToast).toHaveBeenLastCalledWith(photoTexts.removed);
});

test('draws a reopened window again when the photo arrives', async () => {
  await openAs(RELATIVE_EMAIL, 'child');
  await chooseFile();
  settledAtOnce(() => buttonNamed(photoTexts.send).click());
  await settled(() => closeWindow(WindowName.PHOTO));
  await settled(() => pageAction('openPhoto')('child'));
  await answered(() => buttonsNamed(photoTexts.send).at(0)?.blur());
  expect(hasPhoto('child')).toBe(true);
  expect(buttonsNamed(photoTexts.remove)).toHaveLength(1);
  expect(isOpen()).toBe(true);
});

test('ignores a press while it sends', async () => {
  setPhotos([{ personId: 'child', version: 'first' }]);
  await openAs(RELATIVE_EMAIL, 'child');
  await pressAndWait(photoTexts.remove);
  settledAtOnce(() => buttonNamed(photoTexts.remove).click());
  expect(screen.getByTestId('status')).toHaveTextContent(photoTexts.saving);
  await pressAndWait(photoTexts.cancel);
  expect(actions.showToast).toHaveBeenCalledExactlyOnceWith(photoTexts.removed);
});

test('opens nothing to change for someone else', async () => {
  await openAs(RELATIVE_EMAIL, 'aunt');
  expect(isOpen()).toBe(false);
});

test('shows the photo of someone else without the buttons', async () => {
  setPhotos([{ personId: 'aunt', version: 'first' }]);
  await openAs(RELATIVE_EMAIL, 'aunt');
  expect(isOpen()).toBe(true);
  expect(screen.getByTestId('person-photo')).toBeInTheDocument();
  expect(screen.queryByTestId('file')).toBeNull();
  expect(buttonsNamed(photoTexts.remove)).toHaveLength(0);
});

test('lets the administrator put the photo of anyone', async () => {
  const store = await openAs(ADMINISTRATOR_EMAIL, 'aunt');
  await chooseFile();
  await pressAndWait(photoTexts.send);
  expect(store.entries.has('person-photo:aunt')).toBe(true);
});

test('keeps the window open and says why when the server refuses', async () => {
  await openAs(RELATIVE_EMAIL, 'child', memoryStore());
  await chooseFile();
  await pressAndWait(photoTexts.send);
  expect(isOpen()).toBe(true);
  expect(screen.getByTestId('status')).toHaveTextContent(copy.text.photoOfAnother);
  expect(hasPhoto('child')).toBe(false);
});

test('tells of a refusal that comes after the window closed', async () => {
  await openAs(RELATIVE_EMAIL, 'child', memoryStore());
  await chooseFile();
  settledAtOnce(() => buttonNamed(photoTexts.send).click());
  await answered(() => buttonNamed(photoTexts.cancel).click());
  expect(actions.showToast).toHaveBeenCalledExactlyOnceWith(copy.text.photoOfAnother);
});

test('says when a file is not a picture', async () => {
  DecodedPhoto.isBroken = true;
  await openAs(RELATIVE_EMAIL, 'child');
  await chooseFile();
  expect(screen.getByTestId('status')).toHaveTextContent(photoTexts.unreadable);
  expect(buttonsNamed(photoTexts.send)).toHaveLength(0);
  expect(revokeAddress).toHaveBeenCalledExactlyOnceWith(FILE_ADDRESS);
});

test('says when the device cannot make the photo', async () => {
  showJpeg(null);
  await openAs(RELATIVE_EMAIL, 'child');
  await chooseFile();
  await pressAndWait(photoTexts.send);
  expect(screen.getByTestId('status')).toHaveTextContent(photoTexts.unreadable);
});

test('frames the face with a finger, two fingers, the bar and the keys', async () => {
  await openAs(RELATIVE_EMAIL, 'child');
  await chooseFile();
  const stage = screen.getByRole('group', { name: photoTexts.cropLabel });
  expect(pictureStyle()).toMatchObject({ left: '-50%', width: '200%' });
  fireEvent.pointerMove(stage, { clientX: 90, clientY: 0, pointerId: 1 });
  expect(pictureStyle().left).toBe('-50%');
  fireEvent.pointerDown(stage, { clientX: 0, clientY: 0, pointerId: 1 });
  fireEvent.pointerMove(stage, { clientX: 50, clientY: 0, pointerId: 1 });
  expect(pictureStyle().left).toBe('-25%');
  fireEvent.pointerDown(stage, { clientX: 150, clientY: 0, pointerId: 2 });
  fireEvent.pointerMove(stage, { clientX: 250, clientY: 0, pointerId: 2 });
  expect(pictureStyle().width).toBe('400%');
  fireEvent.pointerUp(stage, { pointerId: 1 });
  fireEvent.pointerUp(stage, { pointerId: 2 });
  const bar = screen.getByRole('slider', { name: photoTexts.zoom });
  expect(bar).toHaveValue('2');
  fireEvent.change(bar, { target: { value: '1' } });
  expect(pictureStyle().width).toBe('200%');
  const before = pictureStyle().left;
  fireEvent.keyDown(stage, { key: 'ArrowRight' });
  expect(pictureStyle().left).not.toBe(before);
  const after = pictureStyle().left;
  fireEvent.keyDown(stage, { key: 'a' });
  expect(pictureStyle().left).toBe(after);
  expect(fireEvent.wheel(stage, { deltaY: -100 })).toBe(false);
  expect(pictureStyle().width).not.toBe('200%');
});

test('opens the photo that the camera of the sheet chose', async () => {
  serveWorker(RELATIVE_EMAIL, linkedStore());
  await answered(() => pageAction('changePhoto')('child', file));
  expect(buttonsNamed(photoTexts.send)).toHaveLength(1);
  await pressAndWait(photoTexts.cancel);
  expect(isOpen()).toBe(false);
  await openAs(RELATIVE_EMAIL, 'child');
  expect(buttonsNamed(photoTexts.send)).toHaveLength(0);
});

test('lets a guest see the photos and change none', async () => {
  setFamily({ ...sceneFamily, isGuest: true });
  setPhotos([{ personId: 'child', version: 'first' }]);
  await openAs(RELATIVE_EMAIL, 'child');
  expect(isOpen()).toBe(true);
  expect(screen.queryByTestId('file')).toBeNull();
});

test('tells the source of a portrait under the large picture', async () => {
  setFamily({ ...sceneFamily, people: withPortrait('grandfather', portrait, sceneFamily) });
  await openAs(RELATIVE_EMAIL, 'grandfather');
  const text = `${photoTexts.imagined} ${portrait.credit} ${portrait.detail}`;
  expect(screen.getByRole('dialog')).toHaveTextContent(text);
  const source = screen.getByRole('link', { name: photoTexts.seeSource });
  expect(source).toHaveAttribute('href', portrait.address);
  await settled(() => setPhotos([{ personId: 'grandfather', version: 'first' }]));
  expect(screen.getByRole('dialog')).not.toHaveTextContent(portrait.credit);
});
