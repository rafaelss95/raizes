import { beforeEach, expect, test } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { adminBadgeHtml, adminLockHtml, showAdminMarks } from '#source/client/access/admin-badge';
import { adminBadgeTexts } from '#source/client/texts/access-role-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { controlsLike, showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { roleAs } from '#tests/support/access-role';

beforeEach(() => {
  showControlsPage();
});

test('marks nothing for someone who does not manage the site', () => {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  showAdminMarks();
  expect(adminBadgeHtml()).toBe('');
  expect(adminLockHtml()).toBe('');
  expect(
    controlsLike({ data: { adminMark: anyValue } })
      .map(({ textContent }) => textContent)
      .join(''),
  ).toBe('');
});

test('says that only one person sees it when nobody else manages the site', () => {
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  expect(adminBadgeHtml()).toContain(adminBadgeTexts.soleAdministrator);
  expect(adminLockHtml()).toContain(adminBadgeTexts.soleAdministrator);
});

test('says that the administrators see it when there are more of them', () => {
  setAccessRole(roleAs(AccessProfile.OWNER));
  expect(adminBadgeHtml()).toContain(adminBadgeTexts.administrators);
  expect(adminBadgeHtml()).not.toContain(adminBadgeTexts.soleAdministrator);
  expect(adminBadgeHtml(true)).toContain(adminBadgeTexts.soleAdministrator);
  expect(adminLockHtml(true)).toContain(adminBadgeTexts.soleAdministrator);
});
