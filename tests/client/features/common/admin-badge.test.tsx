import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { AdminLock } from '#source/client/features/common/admin-lock';
import { adminBadgeTexts } from '#source/client/texts/access-role-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { roleAs } from '#tests/support/access-role';

const { administrators, soleAdministrator } = adminBadgeTexts;

test.each([
  { isOwnerOnly: false, role: roleAs(AccessProfile.FAMILY), text: '' },
  { isOwnerOnly: false, role: roleAs(AccessProfile.OWNER, true), text: soleAdministrator },
  { isOwnerOnly: false, role: roleAs(AccessProfile.OWNER), text: administrators },
  { isOwnerOnly: true, role: roleAs(AccessProfile.OWNER), text: soleAdministrator },
])('says "$text" on the badge and on the lock', ({ isOwnerOnly, role, text }) => {
  setAccessRole(role);
  const badge = render(<AdminBadge isOwnerOnly={isOwnerOnly} />);
  const lock = render(<AdminLock isOwnerOnly={isOwnerOnly} />);
  expect(badge.container.textContent).toBe(text);
  expect(lock.container.textContent).toBe(text);
});
