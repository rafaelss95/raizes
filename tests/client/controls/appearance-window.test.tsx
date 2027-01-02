import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { startAppearance } from '#source/client/controls/appearance-window';
import { ThemeChoice } from '#source/client/controls/theme';
import { TextSize } from '#source/client/page/text-size';
import { pageCopy } from '#source/client/texts/page-texts';
import { isScrollLocked } from '#source/client/windows/scroll-lock';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { closeWays, focusedElement } from '#tests/client/windows/close-ways';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const render = vi.fn<PageActions['render']>();

function choose(name: string): Promise<void> {
  return settled(() => screen.getByRole('button', { name }).click());
}

function chosen(group: string): ReadonlyArray<string | null> {
  return within(screen.getByRole('group', { name: group }))
    .getAllByRole('button', { pressed: true })
    .map((option) => option.lastElementChild?.textContent ?? null);
}

beforeEach(async () => {
  vi.clearAllMocks();
  Object.assign(CSSStyleSheet.prototype, { replaceSync: vi.fn<(text: string) => void>() });
  delete document.documentElement.dataset.textSize;
  delete document.documentElement.dataset.theme;
  showScreenPage();
  showAddress('/');
  registerPageActions({ render });
  await settled(startAppearance);
  await settled(() => pageAction('openAppearance')());
});

test('starts with the theme of the device and the normal size, and stores nothing', () => {
  expect(chosen(pageCopy.theme)).toStrictEqual([pageCopy.themeDevice]);
  expect(chosen(pageCopy.textSize)).toStrictEqual([pageCopy.textSizeNormal]);
  expect(storedText(StorageKey.THEME)).toBeNull();
  expect(storedText(StorageKey.TEXT_SIZE)).toBeNull();
});

test('takes the focus and leaves the page its scroll, so that nothing moves to the side', async () => {
  const appearance = screen.getByRole('dialog', { name: pageCopy.appearance });
  await waitFor(() => expect(appearance).toContainElement(focusedElement()));
  expect(isScrollLocked()).toBe(false);
});

test.each(closeWays)('closes with $way', async ({ close }) => {
  await settled(close);
  expect(openWindows().has(WindowName.APPEARANCE)).toBe(false);
});

test('changes the theme and remembers it', async () => {
  await choose(pageCopy.themeDark);
  expect(document.documentElement.dataset.theme).toBe(ThemeChoice.DARK);
  expect(chosen(pageCopy.theme)).toStrictEqual([pageCopy.themeDark]);
  expect(storedText(StorageKey.THEME)).toBe(ThemeChoice.DARK);
  await choose(pageCopy.themeDevice);
  expect(document.documentElement.dataset.theme).toBe(ThemeChoice.LIGHT);
  expect(chosen(pageCopy.theme)).toStrictEqual([pageCopy.themeDevice]);
});

test('changes the size of the text, remembers it, and draws the tree again', async () => {
  await choose(pageCopy.textSizeLargest);
  expect(document.documentElement.dataset.textSize).toBe(TextSize.LARGEST);
  expect(chosen(pageCopy.textSize)).toStrictEqual([pageCopy.textSizeLargest]);
  expect(storedText(StorageKey.TEXT_SIZE)).toBe(TextSize.LARGEST);
  expect(render).toHaveBeenCalledExactlyOnceWith(true);
});

test('shows the stored choices when it opens again', async () => {
  await choose(pageCopy.themeLight);
  await choose(pageCopy.textSizeLarge);
  await settled(() => closeWindow(WindowName.APPEARANCE));
  await settled(() => pageAction('openAppearance')());
  expect(chosen(pageCopy.theme)).toStrictEqual([pageCopy.themeLight]);
  expect(chosen(pageCopy.textSize)).toStrictEqual([pageCopy.textSizeLarge]);
});
