import { expect, test, vi } from 'vitest';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import {
  ancestorCountText,
  ancestorsSentence,
  shareCopy,
  shareFileName,
} from '#source/client/texts/share-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const ANCESTOR_COUNT = 4;
const WHOLE_SENTENCE = `${String(ancestorCountText(ANCESTOR_COUNT))} ${ancestorsSentence(ANCESTOR_COUNT, shareCopy.me)}`;

async function openShare(look: WholePageLook = {}): Promise<void> {
  openWholePage(look);
  controlMatching('[data-element="menu"] [data-opens="share"]').focus();
  controlMatching('[data-element="menu"] [data-opens="share"]').fire('click');
  await vi.advanceTimersByTimeAsync(1);
}

async function sendImage(share: Share): Promise<void> {
  vi.stubGlobal('navigator', { canShare: () => true, share });
  await openShareOnNavigator();
  controlOf('share-send').click();
  await vi.advanceTimersByTimeAsync(1);
}

async function openShareOnNavigator(): Promise<void> {
  controlMatching('[data-element="menu"] [data-opens="share"]').fire('click');
  await vi.advanceTimersByTimeAsync(1);
}

test('draws the picture with how many people came before', async () => {
  await openShare();
  expect(controlOf('share-modal').hidden).toBe(false);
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
  expect(controlOf('share-modal').hidden).toBe(true);
});

test('closes and returns the focus to the button that opened it', async () => {
  await openShare();
  controlOf('share-body').click();
  pressPageKey('Enter');
  expect(controlOf('share-modal').hidden).toBe(false);
  controlOf('share-body').focus();
  pressPageKey('Escape');
  expect(controlOf('share-modal').hidden).toBe(true);
  expect(FakeElement.focused?.dataset.opens).toBe('share');
  pressPageKey('Escape');
  await openShareOnNavigator();
  controlOf('share-modal').click();
  expect(controlOf('share-modal').hidden).toBe(true);
});

type Share = (content: ShareData) => Promise<void>;
