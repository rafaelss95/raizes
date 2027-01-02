import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import { setAccessRole } from '#source/client/access/access-role';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { leaveRoot } from '#source/client/app/react-root';
import { showAdminMenu } from '#source/client/controls/admin-menu';
import { setMenuOpen, turnMenuTo } from '#source/client/controls/menu-page';
import { MenuPage } from '#source/client/controls/menu-state';
import { setUnreadWindows } from '#source/client/controls/unread-windows';
import { elementOf } from '#source/client/page/dom';
import { adminBadgeTexts } from '#source/client/texts/access-role-texts';
import { adminMenuTexts, attentionText } from '#source/client/texts/controls-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { openDrawnMenu, showDrawnMenu } from '#tests/client/controls/fakes/drawn-menu-page';
import { answered, settled } from '#tests/client/windows/screen-page';
import { roleAs } from '#tests/support/access-role';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const actions = {
  openFailures: vi.fn<PageActions['openFailures']>(),
  openHistory: vi.fn<PageActions['openHistory']>(),
  openWeekSummary: vi.fn<PageActions['openWeekSummary']>(),
  renderPanel: vi.fn<PageActions['renderPanel']>(),
  seeNews: vi.fn<PageActions['seeNews']>(),
  showMenu: vi.fn<PageActions['showMenu']>(),
};

async function becomes(role: Parameters<typeof setAccessRole>[0]): Promise<void> {
  await settled(() => {
    setAccessRole(role);
    showAdminMenu();
  });
}

function isMenuOpen(): boolean {
  return elementOf('menu-button', HTMLElement).getAttribute('aria-expanded') === 'true';
}

function openedNames(): ReadonlyArray<string | undefined> {
  return within(screen.getByTestId('admin-page'))
    .getAllByRole('button', { hidden: true })
    .flatMap(({ dataset: { opens } }) => (opens == null ? [] : [opens]));
}

async function openPage(): Promise<void> {
  await openDrawnMenu();
  await settled(() => screen.getByTestId('administration').click());
}

beforeEach(async () => {
  vi.clearAllMocks();
  showAddress('/');
  setUnreadWindows([]);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The page is offline.')));
  await showDrawnMenu();
  registerPageActions(actions);
  await becomes(roleAs(AccessProfile.OWNER, true));
});

test('joins what only an administrator sees behind one item', async () => {
  const group = screen.getByTestId('admin-menu');
  expect(group).toHaveAttribute('aria-label', adminBadgeTexts.soleAdministrator);
  expect(within(group).getAllByRole('button', { hidden: true })).toHaveLength(1);
  await openPage();
  expect(openedNames()).toStrictEqual([
    'suggestions',
    'proposal',
    'access',
    'alerts',
    'history',
    'week-summary',
    'backups',
  ]);
});

test('keeps what only the owner opens out of the menu of the other administrators', async () => {
  await becomes(roleAs(AccessProfile.ADMINISTRATOR));
  await openPage();
  expect(openedNames()).toStrictEqual(['suggestions', 'access', 'alerts', 'history']);
  const page = within(screen.getByTestId('admin-page'));
  expect(page.getByRole('button', { name: adminMenuTexts.addGuest })).toBeInTheDocument();
  expect(page.queryByRole('button', { name: adminMenuTexts.access })).not.toBeInTheDocument();
});

test('shows the only item of a profile directly, with its lock', async () => {
  const role = roleAs(AccessProfile.FAMILY);
  await becomes({ ...role, permissions: { ...role.permissions, canSeeHistory: true } });
  await openDrawnMenu();
  expect(screen.queryByTestId('administration')).toBeNull();
  const [item] = within(screen.getByTestId('admin-menu')).getAllByRole('button');
  expect(item).toHaveAttribute('data-opens', WindowName.HISTORY);
  expect(item).toHaveTextContent(adminBadgeTexts.administrators);
});

test('turns to the list inside the menu, and back with the button, Escape or the address', async () => {
  await openPage();
  expect(openWindows().has(WindowName.ADMINISTRATION)).toBe(true);
  const back = screen.getByTestId('administration-back');
  expect(back).toHaveFocus();
  expect(back).toHaveAccessibleName(adminMenuTexts.back);
  await settled(() => back.click());
  expect(screen.queryByTestId('admin-page')).toBeNull();
  expect(screen.getByTestId('administration')).toHaveFocus();
  await settled(() => screen.getByTestId('administration').click());
  await settled(() => {
    fireEvent.keyDown(document.body, { key: 'Escape' });
  });
  expect(screen.queryByTestId('admin-page')).toBeNull();
  expect(isMenuOpen()).toBe(true);
  await settled(() => screen.getByTestId('administration').click());
  await settled(() => closeWindow(WindowName.ADMINISTRATION));
  expect(openWindows().has(WindowName.ADMINISTRATION)).toBe(false);
  expect(screen.queryByTestId('admin-page')).toBeNull();
});

test('gives the focus to the way back when the address opened the list before it was drawn', async () => {
  await settled(() => leaveRoot(elementOf('menu', HTMLElement)));
  setMenuOpen(true);
  turnMenuTo(MenuPage.ADMINISTRATION);
  await showDrawnMenu({ isStarted: true });
  expect(screen.getByTestId('administration-back')).toHaveFocus();
});

test('leaves the list when the menu closes or the profile loses it', async () => {
  await openPage();
  await settled(() => elementOf('menu-button', HTMLElement).click());
  expect(screen.queryByTestId('admin-page')).toBeNull();
  await openPage();
  await becomes(roleAs(AccessProfile.FAMILY));
  expect(screen.queryByTestId('admin-page')).toBeNull();
  expect(openWindows().has(WindowName.ADMINISTRATION)).toBe(false);
});

test('opens the list from the address only for who has it', async () => {
  await becomes(roleAs(AccessProfile.FAMILY));
  serveWorker(ADMINISTRATOR_EMAIL);
  await answered(() => showWindow(WindowName.ADMINISTRATION, ''));
  expect(screen.getByTestId('admin-page')).toBeInTheDocument();
  expect(isMenuOpen()).toBe(true);
  expect(actions.showMenu).toHaveBeenCalledOnce();
  await settled(() => closeWindow(WindowName.ADMINISTRATION));
  await becomes(roleAs(AccessProfile.FAMILY));
  serveWorker(RELATIVE_EMAIL);
  await answered(() => showWindow(WindowName.ADMINISTRATION, ''));
  expect(openWindows().has(WindowName.ADMINISTRATION)).toBe(false);
});

test('adds up what is new inside, and opens the tab that asks for attention', async () => {
  await settled(() => setUnreadWindows([WindowName.FAILURES]));
  await openDrawnMenu();
  const count = within(screen.getByTestId('administration')).getByTestId('menu-count');
  expect(count).toHaveTextContent(`1${attentionText(1)}`);
  await settled(() => screen.getByTestId('administration').click());
  await settled(() => screen.getByText(adminMenuTexts.maintenance).click());
  expect(actions.openFailures).toHaveBeenCalledOnce();
  expect(actions.seeNews).toHaveBeenCalledExactlyOnceWith(WindowName.FAILURES);
});

test('opens a window from the list', async () => {
  await openPage();
  await settled(() => screen.getByText(adminMenuTexts.history).click());
  expect(actions.openHistory).toHaveBeenCalledOnce();
  await openPage();
  await settled(() => screen.getByText(adminMenuTexts.weekSummary).click());
  expect(actions.openWeekSummary).toHaveBeenCalledOnce();
  expect(isMenuOpen()).toBe(false);
});

test('gives no group to anyone else, who keeps the suggestions they sent', async () => {
  expect(screen.queryByText(pageCopy.suggestions)).toBeNull();
  await becomes(roleAs(AccessProfile.FAMILY));
  expect(screen.queryByTestId('admin-menu')).toBeNull();
  expect(screen.getByText(pageCopy.suggestions)).toBeInTheDocument();
});
