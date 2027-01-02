import { expect, test, vi } from 'vitest';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { startMenu } from '#source/client/controls/menu';
import { menuCopy } from '#source/client/texts/controls-texts';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlLike, controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

function isMenuOpen(): boolean {
  return controlOf('menu').classList.contains('open-state');
}

function openItem(name: string): void {
  controlLike({ data: { opens: name } }).fire('click');
}

test('opens the menu and marks its news as seen', () => {
  startSampleControls();
  const button = controlOf('menu-button');
  button.click();
  expect(isMenuOpen()).toBe(true);
  expect(button.ariaLabel).toBe(menuCopy.close);
  expect(button.classList.contains('news')).toBe(false);
  expect(storedText(StorageKey.MENU)).toBe('2026-03-04');
  button.click();
  expect(isMenuOpen()).toBe(false);
  expect(button.ariaLabel).toBe(menuCopy.open);
});

test('closes with Escape or a press outside', () => {
  startSampleControls();
  controlOf('menu-button').click();
  controlOf('menu').fire('pointerdown');
  expect(isMenuOpen()).toBe(true);
  pressPageKey('Escape');
  expect(isMenuOpen()).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
  controlOf('menu-button').click();
  controlOf('world').fire('pointerdown');
  expect(isMenuOpen()).toBe(false);
});

test.each([
  { action: 'openDates', item: 'dates' },
  { action: 'openGlossary', item: 'glossary' },
  { action: 'openOrigins', item: 'origins' },
  { action: 'openStories', item: 'stories' },
  { action: 'openExport', item: 'export' },
  { action: 'showPaths', item: 'paths' },
] as const)('opens $item from the menu', ({ action, item }) => {
  const actions = startSampleControls();
  controlOf('menu-button').click();
  openItem(item);
  expect(isMenuOpen()).toBe(false);
  expect(actions[action]).toHaveBeenCalledOnce();
});

test('shows the opening and then the tour', () => {
  const { showOpening } = startSampleControls();
  const openTour = vi.fn<() => void>();
  registerPageActions({ openTour });
  openItem('presentation');
  expect(showOpening).toHaveBeenCalledExactlyOnceWith(openTour);
  expect(openTour).toHaveBeenCalledOnce();
});

test('opens the windows that belong to this page', () => {
  startSampleControls();
  openItem('start');
  expect(controlOf('start-modal').hidden).toBe(false);
  openItem('appearance');
  expect(openWindows().has(WindowName.APPEARANCE)).toBe(true);
  openItem('archive');
  expect(openWindows().has(WindowName.ARCHIVE)).toBe(true);
});

test('keeps what an administrator sees when the server does not answer', async () => {
  startSampleControls();
  await settledAnswers();
  storeText(StorageKey.ADMINISTRATOR, 'true');
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The page is offline.')));
  startMenu();
  await settledAnswers();
  expect(storedText(StorageKey.ADMINISTRATOR)).toBe('true');
  expect(controlOf('sent-suggestions').hidden).toBe(true);
});
