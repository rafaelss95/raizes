import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { startMenu } from '#source/client/controls/menu';
import { changeMenu } from '#source/client/controls/menu-state';
import { elementOf } from '#source/client/page/dom';
import { menuCopy } from '#source/client/texts/controls-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { openDrawnMenu, showDrawnMenu } from '#tests/client/controls/fakes/drawn-menu-page';
import { answered, settled } from '#tests/client/windows/screen-page';

const actions = {
  openAbout: vi.fn<PageActions['openAbout']>(),
  openDates: vi.fn<PageActions['openDates']>(),
  openGlossary: vi.fn<PageActions['openGlossary']>(),
  openOrigins: vi.fn<PageActions['openOrigins']>(),
  openStories: vi.fn<PageActions['openStories']>(),
  showPaths: vi.fn<PageActions['showPaths']>(),
};

function isMenuOpen(): boolean {
  return menuButton().getAttribute('aria-expanded') === 'true';
}

function menuButton(): HTMLElement {
  return elementOf('menu-button', HTMLElement);
}

beforeEach(async () => {
  vi.clearAllMocks();
  showAddress('/');
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The page is offline.')));
  await showDrawnMenu();
  registerPageActions(actions);
});

test('opens the menu and marks its news as seen', async () => {
  vi.setSystemTime(new Date('2026-03-04T12:00:00'));
  await settled(() => changeMenu({ hasNews: true, todayNote: '1 hoje' }));
  expect(menuButton()).toHaveAttribute('data-news');
  expect(screen.getByTestId('menu-today')).toHaveTextContent('1 hoje');
  await openDrawnMenu();
  expect(isMenuOpen()).toBe(true);
  expect(screen.getByTestId('menu-list')).toHaveAttribute('data-open');
  expect(menuButton()).toHaveAccessibleName(menuCopy.close);
  expect(menuButton()).not.toHaveAttribute('data-news');
  expect(storedText(StorageKey.MENU)).toBe('2026-03-04');
  await settled(() => menuButton().click());
  expect(isMenuOpen()).toBe(false);
  expect(menuButton()).toHaveAccessibleName(menuCopy.open);
});

test('closes with Escape or a press outside', async () => {
  await openDrawnMenu();
  await settled(() => {
    fireEvent.pointerDown(screen.getByTestId('menu-list'));
  });
  expect(isMenuOpen()).toBe(true);
  await settled(() => {
    fireEvent.keyDown(document.body, { key: 'Escape' });
  });
  expect(isMenuOpen()).toBe(false);
  expect(menuButton()).toHaveFocus();
  await openDrawnMenu();
  await settled(() => {
    fireEvent.pointerDown(document.body);
  });
  expect(isMenuOpen()).toBe(false);
});

test.each([
  { action: 'openAbout', text: pageCopy.about },
  { action: 'openDates', text: pageCopy.dates },
  { action: 'openGlossary', text: pageCopy.glossary },
  { action: 'openOrigins', text: pageCopy.origins },
  { action: 'openStories', text: pageCopy.stories },
  { action: 'showPaths', text: pageCopy.beginning },
] as const)('opens $text from the menu and returns the focus', async ({ action, text }) => {
  await openDrawnMenu();
  await settled(() => screen.getByRole('button', { name: text }).click());
  expect(isMenuOpen()).toBe(false);
  expect(menuButton()).toHaveFocus();
  expect(actions[action]).toHaveBeenCalledOnce();
});

test('shows the opening and then the tour', async () => {
  const openTour = vi.fn<() => void>();
  const showOpening = vi.fn<PageActions['showOpening']>();
  registerPageActions({ openTour, showOpening });
  await openDrawnMenu();
  await settled(() => screen.getByRole('button', { name: pageCopy.presentation }).click());
  expect(showOpening).toHaveBeenCalledExactlyOnceWith(openTour);
});

test('opens with a press made before it is drawn', async () => {
  const showMenu = vi.fn<() => void>();
  await showDrawnMenu({ isDrawn: false });
  registerPageActions({ showMenu });
  menuButton().click();
  expect(showMenu).toHaveBeenCalledOnce();
  await showDrawnMenu({ isStarted: true });
  pageAction('showMenu')();
  expect(isMenuOpen()).toBe(true);
});

test('keeps what an administrator sees when the server does not answer', async () => {
  storeText(StorageKey.ADMINISTRATOR, 'true');
  await answered(startMenu);
  expect(storedText(StorageKey.ADMINISTRATOR)).toBe('true');
  expect(screen.queryByText(pageCopy.suggestions)).toBeNull();
});

test.each([pageCopy.book, pageCopy.recollection, pageCopy.suggestions])(
  'hides %s from a guest',
  async (text) => {
    await openDrawnMenu();
    expect(screen.getByRole('button', { name: text })).toHaveAttribute('data-family-only');
  },
);
