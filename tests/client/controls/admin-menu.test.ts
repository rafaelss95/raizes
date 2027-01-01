import { beforeEach, expect, test, vi } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { hideSentSuggestions, showAdminMenu } from '#source/client/controls/admin-menu';
import { MenuPage } from '#source/client/controls/menu-page';
import {
  refreshNotifications,
  unreadCountFor,
} from '#source/client/notifications/notification-store';
import { adminBadgeTexts } from '#source/client/texts/access-texts';
import { attentionText } from '#source/client/texts/controls-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { NotificationKind } from '#source/infrastructure/wire-format';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import {
  controlOf,
  controlsLike,
  press,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { roleAs } from '#tests/support/access-role';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const adminGroup = { part: 'admin-menu' };
const adminPage = { part: 'admin-page' };
const entry = { data: { element: 'administration' } };
const failure = {
  authorName: '',
  createdAt: '2026-03-04T10:00:00.000Z',
  id: 'failure-1',
  kind: NotificationKind.FAILURE,
  message: 'iPhone',
  subject: 'book',
  suggestionId: '',
};

function adminGroups(): number {
  return controlsLike(adminGroup).length;
}

function openedNames(): ReadonlyArray<string | undefined> {
  return controlsLike({ data: { opens: anyValue }, inside: adminPage }).map(
    ({ dataset }) => dataset.opens,
  );
}

function shownPage(): string | undefined {
  return controlOf('menu-list').dataset.page;
}

function openPage(): void {
  controlOf('menu-button').click();
  press(entry);
}

beforeEach(() => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The page is offline.')));
  startSampleControls();
  setAccessRole(roleAs(AccessProfile.OWNER, true));
});

test('joins what only an administrator sees behind one item, which holds the lock', () => {
  showAdminMenu();
  const [group] = controlsLike(adminGroup);
  expect(group?.getAttribute('aria-label')).toBe(adminBadgeTexts.soleAdministrator);
  expect(controlsLike({ inside: adminGroup, role: 'button' })).toHaveLength(1);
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

test('keeps what only the owner opens out of the menu of the other administrators', () => {
  setAccessRole(roleAs(AccessProfile.ADMINISTRATOR));
  showAdminMenu();
  expect(openedNames()).toStrictEqual(['suggestions', 'alerts', 'history']);
});

test('shows the only item of a profile directly, with its lock', () => {
  const role = roleAs(AccessProfile.ADMINISTRATOR);
  setAccessRole({
    ...role,
    permissions: { ...role.permissions, canEdit: false, canReview: false },
  });
  showAdminMenu();
  expect(controlsLike(entry)).toHaveLength(0);
  expect(controlsLike(adminPage)).toHaveLength(0);
  expect(controlsLike({ data: { opens: 'history' }, inside: adminGroup })).toHaveLength(1);
});

test('turns to the list inside the menu, and back with the button, Escape or the address', () => {
  showAdminMenu();
  openPage();
  expect(shownPage()).toBe(MenuPage.ADMINISTRATION);
  expect(openWindows().has(WindowName.ADMINISTRATION)).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('administration-back'));
  press({ data: { element: 'administration-back' } });
  expect(shownPage()).toBe(MenuPage.MAIN);
  expect(FakeElement.focused).toBe(controlOf('administration'));
  press(entry);
  pressPageKey('Escape');
  expect(shownPage()).toBe(MenuPage.MAIN);
  expect(controlOf('menu').classList.contains('open-state')).toBe(true);
  press(entry);
  closeWindow(WindowName.ADMINISTRATION);
  expect(openWindows().has(WindowName.ADMINISTRATION)).toBe(false);
  expect(shownPage()).toBe(MenuPage.MAIN);
});

test('leaves the list when the menu closes or the profile loses it', () => {
  showAdminMenu();
  openPage();
  controlOf('menu-button').click();
  expect(shownPage()).toBe(MenuPage.MAIN);
  openPage();
  setAccessRole(roleAs(AccessProfile.FAMILY));
  showAdminMenu();
  expect(shownPage()).toBe(MenuPage.MAIN);
});

test('opens the list from the address only for who has it', async () => {
  serveWorker(ADMINISTRATOR_EMAIL);
  showWindow(WindowName.ADMINISTRATION, '');
  await settledAnswers();
  expect(shownPage()).toBe(MenuPage.ADMINISTRATION);
  expect(controlOf('menu').classList.contains('open-state')).toBe(true);
  startSampleControls();
  setAccessRole(roleAs(AccessProfile.FAMILY));
  serveWorker(RELATIVE_EMAIL);
  showWindow(WindowName.ADMINISTRATION, '');
  await settledAnswers();
  expect(openWindows().has(WindowName.ADMINISTRATION)).toBe(false);
});

test('adds up what is new inside, and opens the tab that asks for attention', async () => {
  const answer = { notifications: [failure], now: failure.createdAt, readIds: [] };
  vi.stubGlobal('fetch', async (): Promise<Response> => {
    await Promise.resolve();
    return Response.json({ ok: true, ...answer });
  });
  await refreshNotifications();
  const actions = startSampleControls();
  registerPageActions({ openFailures: actions.openBackups });
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  showAdminMenu();
  const [badge] = controlsLike({ inside: entry, part: 'menu-count' });
  expect(badge?.textContent).toBe('1');
  expect(badge?.getAttribute('aria-label')).toBe(attentionText(1));
  openPage();
  press({ data: { opens: 'failures' } });
  expect(actions.openBackups).toHaveBeenCalledOnce();
  await settledAnswers();
  expect(unreadCountFor([WindowName.FAILURES])).toBe(0);
});

test('opens a window from the list', () => {
  const actions = startSampleControls();
  showAdminMenu();
  openPage();
  press({ data: { opens: 'history' } });
  expect(actions.openHistory).toHaveBeenCalledOnce();
  press({ data: { opens: 'week-summary' } });
  expect(actions.openWeekSummary).toHaveBeenCalledOnce();
  expect(controlOf('menu').classList.contains('open-state')).toBe(false);
});

test('gives no group to anyone else, who keeps the suggestions they sent', () => {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  showAdminMenu();
  expect(adminGroups()).toBe(0);
  expect(controlOf('sent-suggestions').hidden).toBe(false);
});

test('moves the suggestions once, and hides the old item at once on the next visit', () => {
  showAdminMenu();
  expect(controlOf('sent-suggestions').hidden).toBe(true);
  startSampleControls();
  storeText(StorageKey.ADMINISTRATOR, null);
  hideSentSuggestions();
  expect(controlOf('sent-suggestions').hidden).toBe(false);
  storeText(StorageKey.ADMINISTRATOR, 'true');
  hideSentSuggestions();
  expect(controlOf('sent-suggestions').hidden).toBe(true);
});
