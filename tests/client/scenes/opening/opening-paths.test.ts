import { expect, test, vi } from 'vitest';
import type { WholePage } from '#tests/client/app/fakes/whole-page';
import { openPerson } from '#source/client/app/open-person';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';

const SETTLED_IN_MILLISECONDS = 1500;
const onClose = vi.fn<() => void>();
const windowPaths = [
  ['opening-stories', WindowName.STORIES],
  ['opening-documents', WindowName.ARCHIVE],
] as const;

function arePathsShown(): boolean {
  return !controlOf('opening').hidden && controlOf('opening-end').classList.contains('ready');
}

function openPaths(isMotionReduced = false): WholePage {
  onClose.mockClear();
  const page = openWholePage({ isMotionReduced });
  pageAction('showPaths')(onClose);
  return page;
}

async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(SETTLED_IN_MILLISECONDS);
}

test.each(windowPaths)('comes back to the paths after %s', async (buttonId, name) => {
  openPaths();
  expect(arePathsShown()).toBe(true);
  controlOf(buttonId).click();
  await settle();
  expect(controlOf('opening').hidden).toBe(true);
  expect(openWindows().has(name)).toBe(true);
  closeWindow(name);
  await settle();
  expect(openWindows().has(name)).toBe(false);
  expect(arePathsShown()).toBe(true);
  expect(onClose).not.toHaveBeenCalled();
  controlOf('opening-enter').click();
  await settle();
  expect(controlOf('opening').hidden).toBe(true);
  expect(onClose).toHaveBeenCalledOnce();
});

test('comes back to the paths with the back button and less motion', async () => {
  const { history } = openPaths(true);
  await settle();
  controlOf('opening-stories').click();
  await settle();
  expect(openWindows().has(WindowName.STORIES)).toBe(true);
  history.go(-1);
  await settle();
  expect(openWindows().has(WindowName.STORIES)).toBe(false);
  expect(arePathsShown()).toBe(true);
});

test('leaves the visitor with the person chosen in a story', async () => {
  openPaths();
  controlOf('opening-stories').click();
  await settle();
  closeWindow(WindowName.STORIES);
  openPerson('father');
  await settle();
  expect(controlOf('opening').hidden).toBe(true);
});

test('stops a first visit at the paths when the film is skipped', async () => {
  openWholePage({ stored: {} });
  expect(arePathsShown()).toBe(false);
  controlOf('opening-skip').click();
  await settle();
  expect(arePathsShown()).toBe(true);
});
