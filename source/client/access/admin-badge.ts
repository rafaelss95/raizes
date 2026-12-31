import { adminBadgeTexts } from '#source/client/texts/access-texts';

const LOCK_ICON =
  '<svg aria-hidden="true" fill="none" height="13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="13"><path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3" /></svg>';
const role: AdministratorRole = { isAdministrator: false, isSole: false };

export function adminBadgeHtml(): string {
  return role.isAdministrator ? `<span class="admin-badge">${LOCK_ICON}${badgeText()}</span>` : '';
}

export function adminLockHtml(): string {
  return role.isAdministrator
    ? `<span aria-label="${badgeText()}" class="admin-lock" data-icon role="img">${LOCK_ICON}</span>`
    : '';
}

export function isAdministrator(): boolean {
  return role.isAdministrator;
}

export function setAdministratorRole(known: AdministratorRole): void {
  Object.assign(role, known);
}

export function showAdminMarks(): void {
  for (const mark of document.querySelectorAll<HTMLElement>('[data-admin-mark]')) {
    mark.innerHTML = mark.dataset.adminMark === 'lock' ? adminLockHtml() : adminBadgeHtml();
  }
}

export function badgeText(): string {
  return role.isSole ? adminBadgeTexts.soleAdministrator : adminBadgeTexts.administrators;
}

type AdministratorRole = { isAdministrator: boolean; isSole: boolean };
