import { beforeEach, expect, test } from 'vitest';
import {
  adminBadgeHtml,
  adminLockHtml,
  setAdministratorRole,
  showAdminMarks,
} from '#source/client/access/admin-badge';
import { adminBadgeTexts } from '#source/client/texts/access-texts';
import { controlsMatching, showControlsPage } from '#tests/client/controls/fakes/controls-page';

beforeEach(() => {
  showControlsPage();
});

test('marks nothing for someone who does not manage the site', () => {
  setAdministratorRole({ isAdministrator: false, isOwner: false, isSole: false });
  showAdminMarks();
  expect(adminBadgeHtml()).toBe('');
  expect(adminLockHtml()).toBe('');
  expect(
    controlsMatching('[data-admin-mark]')
      .map(({ textContent }) => textContent)
      .join(''),
  ).toBe('');
});

test('says that only one person sees it when nobody else manages the site', () => {
  setAdministratorRole({ isAdministrator: true, isOwner: true, isSole: true });
  expect(adminBadgeHtml()).toContain(adminBadgeTexts.soleAdministrator);
  expect(adminLockHtml()).toContain(adminBadgeTexts.soleAdministrator);
});

test('says that the administrators see it when there are more of them', () => {
  setAdministratorRole({ isAdministrator: true, isOwner: true, isSole: false });
  expect(adminBadgeHtml()).toContain(adminBadgeTexts.administrators);
  expect(adminBadgeHtml()).not.toContain(adminBadgeTexts.soleAdministrator);
  expect(adminBadgeHtml(true)).toContain(adminBadgeTexts.soleAdministrator);
  expect(adminLockHtml(true)).toContain(adminBadgeTexts.soleAdministrator);
});
