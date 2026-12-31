import { beforeEach, expect, test } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { hideSentSuggestions, showAdminMenu } from '#source/client/controls/admin-menu';
import { adminBadgeTexts } from '#source/client/texts/access-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { roleAs } from '#tests/support/access-role';

const ITEM_COUNT = 5;

function adminGroups(): number {
  return controlsMatching('.admin-menu').length;
}

beforeEach(() => {
  startSampleControls();
  setAccessRole(roleAs(AccessProfile.OWNER, true));
});

test('joins what only an administrator sees in one group, with a lock on each item', () => {
  showAdminMenu();
  const [group] = controlsMatching('.admin-menu');
  expect(group?.getAttribute('aria-label')).toBe(adminBadgeTexts.soleAdministrator);
  expect(group?.querySelectorAll('.admin-badge')).toHaveLength(0);
  expect(group?.querySelectorAll('.admin-lock')).toHaveLength(ITEM_COUNT);
  expect(group?.querySelectorAll('.menu-item').map(({ dataset }) => dataset.opens)).toStrictEqual([
    'suggestions',
    'access',
    'history',
    'backups',
    'failures',
  ]);
});

test('keeps what only the owner opens out of the menu of the other administrators', () => {
  setAccessRole(roleAs(AccessProfile.ADMINISTRATOR));
  showAdminMenu();
  const items = controlsMatching('.admin-menu .menu-item');
  expect(items.map(({ dataset }) => dataset.opens)).toStrictEqual(['suggestions', 'history']);
});

test('opens a window from the group', () => {
  const actions = startSampleControls();
  showAdminMenu();
  controlOf('menu-button').click();
  controlsMatching('[data-opens="history"]').at(0)?.fire('click');
  expect(actions.openHistory).toHaveBeenCalledOnce();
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
