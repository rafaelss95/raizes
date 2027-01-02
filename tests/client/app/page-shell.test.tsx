import { screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { openWindows, registerWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { startPageShell } from '#source/client/app/page-shell';
import { fillSlot, PageSlot } from '#source/client/app/page-slots';
import { leaveRoot } from '#source/client/app/react-root';
import { ViewId, viewState } from '#source/client/app/view-state';
import { changeFilters, filtersState, newFilters } from '#source/client/controls/filters-state';
import { fullScreenState, startFullScreen } from '#source/client/controls/full-screen';
import { legendState } from '#source/client/controls/legend-state';
import { menuState, newMenu } from '#source/client/controls/menu-state';
import { noop } from '#source/client/design-system/noop';
import { PageIsland } from '#source/client/features/page-shell/page-islands';
import { elementOf } from '#source/client/page/dom';
import { pageBodyHtml } from '#source/client/page/page-body';
import {
  activeFiltersText,
  controlsCopy,
  fullScreenCopy,
} from '#source/client/texts/controls-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { limbsState } from '#source/client/tree/limbs-state';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const FILTER_COUNT = 3;
const FIRST_PLACE_IN_PIXELS = 120;
const MENU_TEXT = 'Menu of the test';
const NEXT_PLACE_IN_PIXELS = 90;
const fullScreenPlaces = ['reading', 'tree'];
const islandNames = Object.values(PageIsland);

beforeEach(() => {
  viewState.view = ViewId.CANOPY;
  changeFilters(newFilters());
  legendState.change({ isOpen: false });
  menuState.change(newMenu());
  showScreenPage();
  startFullScreen();
});

function shellButtons(): ReadonlyArray<HTMLElement> {
  return screen.getAllByRole('button', { hidden: true });
}

async function press(name: string): Promise<void> {
  await settled(() => elementOf(name, HTMLElement).click());
}

test('wakes the buttons of the page without drawing any of them again', async () => {
  for (const name of islandNames) {
    await settled(() => leaveRoot(elementOf(name, HTMLElement)));
  }
  document.body.innerHTML = pageBodyHtml({ brandLabel: 'Sample', updateText: '' });
  const drawn = shellButtons();
  expect(drawn.length).toBeGreaterThan(islandNames.length);
  await settled(startPageShell);
  expect(shellButtons()).toStrictEqual(drawn);
  expect(screen.getByRole('button', { name: pageShellTexts.canopyView })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('draws no chosen view before the page knows which one it is', () => {
  document.body.innerHTML = pageBodyHtml({ brandLabel: 'Sample', updateText: '' });
  const views = within(screen.getByRole('group', { name: pageShellTexts.view }));
  expect(views.queryAllByRole('button', { pressed: true })).toHaveLength(0);
});

test.each(['search-button', 'search-trigger'])('opens the search from %s', async (name) => {
  const open = vi.fn<() => void>();
  registerWindow(WindowName.SEARCH, { close: noop, open });
  await press(name);
  expect(open).toHaveBeenCalledOnce();
});

test.each([
  { action: 'openSuggestion', name: 'suggestion-button' },
  { action: 'toggleNotifications', name: 'notifications-button' },
  { action: 'focusRoot', name: 'focus-root-button' },
  { action: 'showMenu', name: 'menu-button' },
] as const)('answers $name', async ({ action, name }) => {
  const answer = vi.fn<() => void>();
  registerPageActions({ [action]: answer });
  await press(name);
  expect(answer).toHaveBeenCalledOnce();
});

test('opens and closes the filters, and says how many are active', async () => {
  registerPageActions({ frameView: noop, moveView: noop, showFilters: noop });
  registerWindow(WindowName.FILTERS, { close: noop, open: noop });
  const button = screen.getByRole('button', { name: controlsCopy.filters });
  expect(elementOf('filters-badge', HTMLElement)).not.toBeVisible();
  await press('filters-button');
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(openWindows().has(WindowName.FILTERS)).toBe(true);
  await press('filters-button');
  expect(filtersState.current().isOpen).toBe(false);
  await settled(() => changeFilters({ filterCount: FILTER_COUNT }));
  expect(button).toHaveAccessibleName(activeFiltersText(FILTER_COUNT));
  expect(elementOf('filters-badge', HTMLElement)).toHaveTextContent(String(FILTER_COUNT));
});

test('hides the filters in the family view, and moves the marker to the chosen view', async () => {
  const button = screen.getByRole('button', { name: pageShellTexts.familyView });
  const views = screen.getByRole('group', { name: pageShellTexts.view });
  const offsetLeft = vi.spyOn(button, 'offsetLeft', 'get').mockReturnValue(FIRST_PLACE_IN_PIXELS);
  await settled(() => {
    viewState.view = ViewId.FAMILY;
  });
  expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(elementOf('filters-button', HTMLElement)).not.toBeVisible();
  expect(views.style.getPropertyValue('--marker-left')).toBe(`${String(FIRST_PLACE_IN_PIXELS)}px`);
  offsetLeft.mockReturnValue(NEXT_PLACE_IN_PIXELS);
  button.dispatchEvent(new Event('resize'));
  expect(views.style.getPropertyValue('--marker-left')).toBe(`${String(NEXT_PLACE_IN_PIXELS)}px`);
});

test('fills the screen from either button, and both say how to leave', async () => {
  Object.assign(elementOf('stage', HTMLElement), { animate: noop });
  const buttons = screen.getAllByRole('button', { name: fullScreenCopy.enter });
  expect(buttons).toHaveLength(fullScreenPlaces.length);
  await press('reading-full-screen');
  expect(fullScreenState.current()).toBe(true);
  for (const button of buttons) {
    expect(button).toHaveAccessibleName(fullScreenCopy.leave);
    expect(button).toHaveAttribute('aria-pressed', 'true');
  }
  await press('reading-full-screen');
  expect(document.documentElement).not.toHaveClass('full-screen');
});

test('opens the legend, and the press does not reach the tree', async () => {
  const onTreePress = vi.fn<() => void>();
  elementOf('viewport', HTMLElement).addEventListener('click', onTreePress);
  await press('legend-button');
  expect(legendState.current().isOpen).toBe(true);
  expect(elementOf('legend-button', HTMLElement)).toHaveAttribute('aria-expanded', 'true');
  expect(onTreePress).not.toHaveBeenCalled();
});

test('says what the button of the limbs does, and rests without limbs', async () => {
  await settled(() => limbsState.change({ areAbsent: true, text: 'Open' }));
  expect(screen.getByRole('button', { name: 'Open' })).toBeDisabled();
});

test('keeps the focus on a button when its part arrives', async () => {
  elementOf('menu-button', HTMLElement).focus();
  await settled(() => fillSlot(PageSlot.MENU, <button type="button">{MENU_TEXT}</button>));
  expect(screen.getByRole('button', { name: MENU_TEXT })).toHaveFocus();
});
