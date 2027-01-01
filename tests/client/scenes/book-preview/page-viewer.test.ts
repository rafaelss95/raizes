import { expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { pageAction } from '#source/client/app/page-actions';
import { samples } from '#source/client/scenes/book-preview/samples';
import { sampledBook } from '#source/client/scenes/book/book-pages';
import { samplePlaceText } from '#source/client/texts/book-texts';
import { LoadingState } from '#source/client/windows/loading';
import { MissingElementError } from '#source/errors/missing-element-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeCanvas, textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeElement as AnyElement } from '#tests/client/scenes/fakes/fake-element';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { everythingStored } from '#tests/support/stored-book';

vi.mock(import('#source/client/scenes/book/book-pages'), { spy: true });

function openViewer(place: number, isMotionReduced = false): FakeElement | undefined {
  openWholePage({ isMotionReduced, stored: everythingStored });
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('setTimeout', queueMicrotask);
  pageAction('openBook')();
  const tile = controlsLike({ part: 'page-tile' })[place];
  tile?.fire('click');
  return tile;
}

function realPages(): ReadonlyArray<FakeElement> {
  return controlsLike({ data: { largePage: anyValue } });
}

function realTexts(): ReadonlyArray<string> {
  return realPages().flatMap((page) => (page instanceof FakeCanvas ? textsOn(page) : []));
}

function slideAt(place: number): FakeElement {
  const slide = controlOf('page-viewer-strip').children[place];
  if (slide == null) {
    throw new MissingElementError(String(place));
  }
  return slide;
}

function loadingAt(place: number): string | undefined {
  return controlLike({ inside: slideAt(place), part: 'loading' }).dataset.loading;
}

function scrollTo(place: number): void {
  const strip = controlOf('page-viewer-strip');
  strip.scrollLeft = place * strip.clientWidth;
  strip.fire('scroll');
}

test('draws the real page over the sample', async () => {
  openViewer(5);
  await vi.waitFor(() => expect(realPages()).toHaveLength(3));
  expect(realTexts().join(' ')).toContain('Ana Clara');
  scrollTo(5);
  expect(realPages()).toHaveLength(3);
});

test('tells the title and the place of each page and stops at the ends', () => {
  const [cover] = samples;
  openViewer(0);
  expect(controlOf('page-viewer-title').textContent).toBe(cover.title);
  expect(controlOf('page-viewer-place').textContent).toBe(samplePlaceText(1, samples.length));
  expect(controlOf('page-viewer-previous').disabled).toBe(true);
  scrollTo(samples.length - 1);
  expect(controlOf('page-viewer-title').textContent).toBe(samples.at(-1)?.title);
  expect(controlOf('page-viewer-next').disabled).toBe(true);
});

test('turns with the buttons and the arrow keys', () => {
  openViewer(2);
  const strip = controlOf('page-viewer-strip');
  controlOf('page-viewer-next').click();
  pressPageKey('ArrowRight');
  controlOf('page-viewer-previous').click();
  pressPageKey('ArrowLeft');
  pressPageKey('a');
  const next = { behavior: 'smooth', left: 3 * strip.clientWidth };
  const previous = { behavior: 'smooth', left: strip.clientWidth };
  expect(strip.scrollTo.mock.calls.flat()).toStrictEqual([next, next, previous, previous]);
});

test('closes only the page with Escape and gives the focus back', async () => {
  const tile = openViewer(3);
  expect(controlOf('book-body').hasAttribute('inert')).toBe(true);
  pressPageKey('Escape');
  pressPageKey('Escape');
  await vi.waitFor(() => expect(controlOf('page-viewer').hidden).toBe(true));
  expect(AnyElement.focused?.getAttribute('aria-label')).toBe(tile?.getAttribute('aria-label'));
  expect(controlOf('book-body').hasAttribute('inert')).toBe(false);
  expect(controlOf('book-modal').hidden).toBe(false);
});

test('opens and closes at once when the person prefers less motion', async () => {
  openViewer(1, true);
  expect(controlOf('page-viewer-night').animate).not.toHaveBeenCalled();
  controlOf('page-viewer-close').click();
  await vi.waitFor(() => expect(controlOf('page-viewer').hidden).toBe(true));
});

test('says that a large page failed and tries again', async () => {
  vi.mocked(sampledBook).mockRejectedValueOnce(new TypeError('The network is down.'));
  openViewer(5);
  await vi.waitFor(() => expect(loadingAt(5)).toBe(LoadingState.FAILED));
  scrollTo(5);
  press({ data: { retry: anyValue }, inside: slideAt(5) });
  await vi.waitFor(() => expect(loadingAt(5)).toBe(LoadingState.READY));
  expect(controlOf('page-viewer').hidden).toBe(false);
});
