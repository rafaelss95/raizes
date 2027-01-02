import { expect, test, vi } from 'vitest';
import { fullScreenCopy } from '#source/client/texts/controls-texts';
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
  const button = controlOf('full-screen-button');
  button.click();
  await passTime(0);
  expect(isFullScreen()).toBe(true);
  expect(button.ariaLabel).toBe(fullScreenCopy.leave);
  expect(requestFullscreen).toHaveBeenCalledOnce();
  expect(controlLike({ data: { element: 'stage' } }).animate).toHaveBeenCalledOnce();
  button.click();
  expect(isFullScreen()).toBe(false);
  expect(button.ariaLabel).toBe(fullScreenCopy.enter);
  expect(exitFullscreen).toHaveBeenCalledOnce();
});

test('works in a browser that refuses or lacks full screen', async () => {
  startSampleControls({ isMotionReduced: true });
  controlOf('full-screen-button').click();
  expect(isFullScreen()).toBe(true);
  controlOf('full-screen-button').click();
  Object.assign(pageRoot(), {
    requestFullscreen: vi
      .fn<() => Promise<void>>()
      .mockRejectedValue(new TypeError('The browser refused.')),
  });
  controlOf('full-screen-button').click();
  await passTime(0);
  expect(isFullScreen()).toBe(true);
  expect(controlLike({ data: { element: 'stage' } }).animate).not.toHaveBeenCalled();
});

test('follows the browser and leaves with Escape when nothing else is open', () => {
  startSampleControls();
  controlOf('full-screen-button').click();
  controlOf('notifications-panel').hidden = false;
  pressPageKey('Escape');
  expect(isFullScreen()).toBe(true);
  controlOf('notifications-panel').hidden = true;
  pressPageKey('Escape');
  expect(isFullScreen()).toBe(false);
  controlOf('full-screen-button').click();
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
  controlOf('full-screen-button').click();
  controlOf('full-screen-button').click();
  await passTime(0);
  expect(requestFullscreen).toHaveBeenCalledOnce();
  expect(exitFullscreen).toHaveBeenCalledOnce();
  expect(isFullScreen()).toBe(false);
});

test('leaves the full screen when the browser left it before it answered', async () => {
  startSampleControls();
  Object.assign(pageRoot(), { requestFullscreen: vi.fn<() => Promise<void>>() });
  controlOf('full-screen-button').click();
  await passTime(0);
  expect(isFullScreen()).toBe(false);
});
