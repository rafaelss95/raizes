import { beforeEach, expect, test } from 'vitest';
import { setAdministratorRole } from '#source/client/access/admin-badge';
import { showAdminMenu } from '#source/client/controls/admin-menu';
import { adminBadgeTexts } from '#source/client/texts/access-texts';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

function adminGroups(): number {
  return controlsMatching('.admin-menu').length;
}

beforeEach(() => {
  startSampleControls();
  setAdministratorRole({ isAdministrator: true, isSole: true });
});

test('joins what only an administrator sees in one group with one lock', () => {
  showAdminMenu(true);
  const [group] = controlsMatching('.admin-menu');
  expect(group?.textContent).toContain(adminBadgeTexts.soleAdministrator);
  expect(group?.querySelectorAll('.admin-badge')).toHaveLength(1);
  expect(group?.querySelectorAll('.menu-item').map(({ dataset }) => dataset.opens)).toStrictEqual([
    'access',
    'history',
  ]);
});

test('opens a window from the group', () => {
  const actions = startSampleControls();
  showAdminMenu(true);
  controlOf('menu-button').click();
  controlsMatching('[data-opens="history"]').at(0)?.fire('click');
  expect(actions.openHistory).toHaveBeenCalledOnce();
  expect(controlOf('menu').classList.contains('open-state')).toBe(false);
});

test('gives no group to anyone else', () => {
  showAdminMenu(false);
  expect(adminGroups()).toBe(0);
});
