import { currentPermissions, isSoleAdministrator } from '#source/client/access/access-role';
import { adminBadgeTexts } from '#source/client/texts/access-role-texts';
import { hasManagement } from '#source/infrastructure/profile-permissions';

const LOCK_ICON =
  '<svg aria-hidden="true" class="admin-lock-drawing" fill="none" height="13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="13"><path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3" /></svg>';
const OWNER_BADGE = 'owner-badge';

export function adminBadgeHtml(isOwnerOnly = false): string {
  return hasManagement(currentPermissions())
    ? `<span class="admin-badge" data-part="admin-badge">${LOCK_ICON}${badgeText(isOwnerOnly)}</span>`
    : '';
}

export function adminLockHtml(isOwnerOnly = false): string {
  return hasManagement(currentPermissions())
    ? `<span aria-label="${badgeText(isOwnerOnly)}" class="admin-lock" data-icon role="img">${LOCK_ICON}</span>`
    : '';
}

export function showAdminMarks(): void {
  for (const mark of document.querySelectorAll<HTMLElement>('[data-admin-mark]')) {
    const { adminMark } = mark.dataset;
    mark.innerHTML =
      adminMark === 'lock' ? adminLockHtml() : adminBadgeHtml(adminMark === OWNER_BADGE);
  }
}

export function badgeText(isOwnerOnly = false): string {
  return isOwnerOnly || isSoleAdministrator()
    ? adminBadgeTexts.soleAdministrator
    : adminBadgeTexts.administrators;
}
