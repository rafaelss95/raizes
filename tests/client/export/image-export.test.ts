import { expect, test, vi } from 'vitest';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ExportScreen } from '#source/client/export/export-screens';
import {
  ancestorCountText,
  ancestorsSentence,
  shareCopy,
  shareFileName,
} from '#source/client/texts/share-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  press,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { holderLike } from '#tests/client/scenes/fakes/element-look';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const ANCESTOR_COUNT = 4;
const exportItem = { data: { opens: 'export' }, inside: 'menu' };
const WHOLE_SENTENCE = `${String(ancestorCountText(ANCESTOR_COUNT))} ${ancestorsSentence(ANCESTOR_COUNT, shareCopy.me)}`;

async function openShare(look: WholePageLook = {}): Promise<void> {
  openWholePage(look);
  controlLike(exportItem).focus();
  press(exportItem);
  press({ data: { screen: 'image' } });
  await vi.advanceTimersByTimeAsync(1);
}

async function sendImage(share: Share): Promise<void> {
  vi.stubGlobal('navigator', { canShare: () => true, share });
  await openShareOnNavigator();
  controlOf('share-send').click();
  await vi.advanceTimersByTimeAsync(1);
}

async function openShareOnNavigator(): Promise<void> {
  pageAction('openExport')(ExportScreen.IMAGE);
  await vi.advanceTimersByTimeAsync(1);
}

test('draws the picture with how many people came before', async () => {
  await openShare();
  expect(controlOf('export-modal').hidden).toBe(false);
  expect(controlOf('share-image')).toHaveProperty('alt', expect.stringContaining(WHOLE_SENTENCE));
  expect(controlOf('share-save')).toHaveProperty('download', shareFileName('ana-clara'));
  expect(controlOf('share-send').hidden).toBe(true);
});

test('speaks of who the tree starts from', async () => {
  await openShare({ isMotionReduced: true, search: '?start=companion' });
  expect(controlOf('share-image')).toHaveProperty(
    'alt',
    expect.stringContaining(ancestorsSentence(0, 'Fabio')),
  );
  expect(controlOf('share-image').animate).not.toHaveBeenCalled();
});

test('sends the picture where the device can share files', async () => {
  openWholePage();
  const share = vi.fn<Share>(() => Promise.resolve());
  await sendImage(share);
  expect(controlOf('share-send').hidden).toBe(false);
  expect(share).toHaveBeenCalledExactlyOnceWith({
    files: [expect.objectContaining({ name: shareFileName('ana-clara') })],
    text: `${WHOLE_SENTENCE}.`,
  });
  expect(controlOf('notice-text').textContent).toBe('');
});

test.each([
  { error: new DOMException('The person gave up.', 'AbortError'), notice: '' },
  { error: new TypeError('The device refused.'), notice: shareCopy.shareFailure },
])('tells "$notice" when the sharing ends with $error.name', async ({ error, notice }) => {
  openWholePage();
  await sendImage(() => Promise.reject(error));
  expect(controlOf('notice-text').textContent).toBe(notice);
});

test('sends nothing without a file', async () => {
  openWholePage();
  FakeCanvas.picture = null;
  const share = vi.fn<Share>(() => Promise.resolve());
  await sendImage(share);
  expect(controlOf('share-send').hidden).toBe(true);
  expect(share).not.toHaveBeenCalled();
});

test('says when the picture is not drawn', async () => {
  openWholePage();
  vi.spyOn(FakeCanvas.prototype, 'toDataURL').mockImplementationOnce(() => {
    throw new TypeError('The canvas is locked.');
  });
  await openShareOnNavigator();
  expect(controlOf('notice-text').textContent).toBe(shareCopy.drawingFailure);
  expect(controlOf('export-modal').hidden).toBe(true);
});

test('closes and returns the focus to the button that opened it', async () => {
  await openShare();
  controlOf('share-body').click();
  pressPageKey('Enter');
  expect(controlOf('export-modal').hidden).toBe(false);
  controlOf('share-body').focus();
  pressPageKey('Escape');
  expect(controlOf('export-modal').hidden).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
  pressPageKey('Escape');
  await openShareOnNavigator();
  controlOf('export-modal').click();
  expect(controlOf('export-modal').hidden).toBe(true);
});

test('keeps the keyboard inside the card', async () => {
  await openShare();
  const save = controlOf('share-save');
  pressPageKey('Tab');
  expect(FakeElement.focused).toBe(controlOf('export-back'));
  save.fire('keydown', { key: 'Tab', shiftKey: true });
  expect(FakeElement.focused).toBe(save);
});

test('keeps the keyboard in the opening and in the card above it', async () => {
  openWholePage({ isMotionReduced: true });
  pageAction('showOpening')(vi.fn<() => void>());
  const skip = controlOf('opening-skip');
  skip.fire('keydown', { key: 'Tab', shiftKey: true });
  expect(FakeElement.focused).toBe(skip);
  pressPageKey('Tab');
  expect(FakeElement.focused).toBe(controlOf('opening-enter'));
  controlOf('opening-share').focus();
  controlOf('opening-share').click();
  await vi.advanceTimersByTimeAsync(1);
  expect(FakeElement.focused).toBe(controlOf('export-modal'));
  pressPageKey('Tab');
  expect(holderLike({ data: { element: 'export-modal' } }, FakeElement.focused)).not.toBeNull();
  pressPageKey('Escape');
  expect(FakeElement.focused).toBe(controlOf('opening-share'));
  controlOf('opening-end').hidden = true;
  pressPageKey('Tab');
  expect(FakeElement.focused).toBe(skip);
  skip.click();
  expect(FakeElement.focused).toBe(controlOf('opening'));
  pressPageKey('Escape');
  pressPageKey('Tab');
  expect(FakeElement.focused).toBe(controlOf('opening'));
});

test('shows only the last card that was asked for', async () => {
  openWholePage();
  const waiting: BlobCallback[] = [];
  const drawing = vi.spyOn(FakeCanvas.prototype, 'toBlob');
  drawing.mockImplementation((receive) => {
    waiting.push(receive);
  });
  await openShareOnNavigator();
  viewState.rootId = 'companion';
  await openShareOnNavigator();
  viewState.rootId = 'child';
  drawing.mockRestore();
  const [older, newer] = waiting;
  newer?.(FakeCanvas.picture);
  await vi.advanceTimersByTimeAsync(1);
  older?.(FakeCanvas.picture);
  await vi.advanceTimersByTimeAsync(1);
  expect(controlOf('share-save')).toHaveProperty('download', shareFileName('fabio'));
});

type Share = (content: ShareData) => Promise<void>;
