import { beforeEach, expect, test } from 'vitest';
import { setAdministratorRole } from '#source/client/access/admin-badge';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { hideSentSuggestions, showAdminMenu } from '#source/client/controls/admin-menu';
import { adminBadgeTexts } from '#source/client/texts/access-texts';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

const ITEM_COUNT = 6;
const owner = { isAdministrator: true, isOwner: true };

function adminGroups(): number {
  return controlsMatching('.admin-menu').length;
}

beforeEach(() => {
  startSampleControls();
  setAdministratorRole({ isAdministrator: true, isOwner: true, isSole: true });
});

test('joins what only an administrator sees in one group, with a lock on each item', () => {
  showAdminMenu(owner);
  const [group] = controlsMatching('.admin-menu');
  expect(group?.getAttribute('aria-label')).toBe(adminBadgeTexts.soleAdministrator);
  expect(group?.querySelectorAll('.admin-badge')).toHaveLength(0);
  expect(group?.querySelectorAll('.admin-lock')).toHaveLength(ITEM_COUNT);
  expect(group?.querySelectorAll('.menu-item').map(({ dataset }) => dataset.opens)).toStrictEqual([
    'suggestions',
    'access',
    'history',
    'week-summary',
    'backups',
    'failures',
  ]);
});

test('keeps what only the owner opens out of the menu of the other administrators', () => {
  showAdminMenu({ isAdministrator: true, isOwner: false });
  const items = controlsMatching('.admin-menu .menu-item');
  expect(items.map(({ dataset }) => dataset.opens)).toStrictEqual(['suggestions', 'history']);
});

test('opens a window from the group', () => {
  const actions = startSampleControls();
  showAdminMenu(owner);
  controlOf('menu-button').click();
  controlsMatching('[data-opens="history"]').at(0)?.fire('click');
  expect(actions.openHistory).toHaveBeenCalledOnce();
  controlsMatching('[data-opens="week-summary"]').at(0)?.fire('click');
  expect(actions.openWeekSummary).toHaveBeenCalledOnce();
  expect(controlOf('menu').classList.contains('open-state')).toBe(false);
});

test('gives no group to anyone else, who keeps the suggestions they sent', () => {
  showAdminMenu({ isAdministrator: false, isOwner: false });
  expect(adminGroups()).toBe(0);
  expect(controlOf('sent-suggestions').hidden).toBe(false);
});

test('moves the suggestions once, and hides the old item at once on the next visit', () => {
  showAdminMenu(owner);
  expect(controlOf('sent-suggestions').hidden).toBe(true);
  startSampleControls();
  storeText(StorageKey.ADMINISTRATOR, null);
  hideSentSuggestions();
  expect(controlOf('sent-suggestions').hidden).toBe(false);
  storeText(StorageKey.ADMINISTRATOR, 'true');
  hideSentSuggestions();
  expect(controlOf('sent-suggestions').hidden).toBe(true);
});
