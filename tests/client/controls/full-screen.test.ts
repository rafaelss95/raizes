import { expect, test, vi } from 'vitest';
import { toggleFullScreen } from '#source/client/controls/full-screen';
import {
  controlLike,
  controlOf,
  pageRoot,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

function isFullScreen(): boolean {
  return pageRoot().classList.contains('full-screen');
}

test('fills the screen and leaves it with the button', async () => {
  startSampleControls();
  const requestFullscreen = vi.fn<() => Promise<void>>(async () => {
    Object.assign(document, { fullscreenElement: pageRoot() });
    await Promise.resolve();
  });
  const exitFullscreen = vi.fn<() => Promise<void>>();
  Object.assign(pageRoot(), { requestFullscreen });
  Object.assign(document, { exitFullscreen });
  toggleFullScreen();
  await passTime(0);
  expect(isFullScreen()).toBe(true);
  expect(requestFullscreen).toHaveBeenCalledOnce();
  expect(controlLike({ data: { element: 'stage' } }).animate).toHaveBeenCalledOnce();
  toggleFullScreen();
  expect(isFullScreen()).toBe(false);
  expect(exitFullscreen).toHaveBeenCalledOnce();
});

test('works in a browser that refuses or lacks full screen', async () => {
  startSampleControls({ isMotionReduced: true });
  toggleFullScreen();
  expect(isFullScreen()).toBe(true);
  toggleFullScreen();
  Object.assign(pageRoot(), {
    requestFullscreen: vi
      .fn<() => Promise<void>>()
      .mockRejectedValue(new TypeError('The browser refused.')),
  });
  toggleFullScreen();
  await passTime(0);
  expect(isFullScreen()).toBe(true);
  expect(controlLike({ data: { element: 'stage' } }).animate).not.toHaveBeenCalled();
});

test('follows the browser and leaves with Escape when nothing else is open', () => {
  startSampleControls();
  toggleFullScreen();
  controlOf('document').hidden = false;
  pressPageKey('Escape');
  expect(isFullScreen()).toBe(true);
  controlOf('document').hidden = true;
  pressPageKey('Escape');
  expect(isFullScreen()).toBe(false);
  toggleFullScreen();
  controlOf('world').fire('fullscreenchange');
  expect(isFullScreen()).toBe(false);
});

test('leaves the full screen when the button is pressed before the browser answers', async () => {
  startSampleControls();
  const requestFullscreen = vi.fn<() => Promise<void>>(async () => {
    await Promise.resolve();
    Object.assign(document, { fullscreenElement: pageRoot() });
  });
  const exitFullscreen = vi.fn<() => Promise<void>>(async () => {
    await Promise.resolve();
    Object.assign(document, { fullscreenElement: null });
  });
  Object.assign(pageRoot(), { requestFullscreen });
  Object.assign(document, { exitFullscreen });
  toggleFullScreen();
  toggleFullScreen();
  await passTime(0);
  expect(requestFullscreen).toHaveBeenCalledOnce();
  expect(exitFullscreen).toHaveBeenCalledOnce();
  expect(isFullScreen()).toBe(false);
});

test('leaves the full screen when the browser left it before it answered', async () => {
  startSampleControls();
  Object.assign(pageRoot(), { requestFullscreen: vi.fn<() => Promise<void>>() });
  toggleFullScreen();
  await passTime(0);
  expect(isFullScreen()).toBe(false);
});
