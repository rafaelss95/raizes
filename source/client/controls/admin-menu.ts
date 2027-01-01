import type { AdminItem } from '#source/client/controls/admin-items';
import { currentPermissions, currentProfile } from '#source/client/access/access-role';
import { adminLockHtml, badgeText } from '#source/client/access/admin-badge';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { WindowName } from '#source/client/app/open-windows';
import { shownAdminItems } from '#source/client/controls/admin-items';
import { isAdministrationShown, MenuPage, showMenuPage } from '#source/client/controls/menu-page';
import { unreadCountFor } from '#source/client/notifications/notification-store';
import { elementOf } from '#source/client/page/dom';
import { adminMenuTexts, attentionText } from '#source/client/texts/controls-texts';
import { unreadBadgeText } from '#source/client/texts/notifications-texts';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

enum AdminPart {
  MENU = 'admin-menu',
  PAGE = 'admin-page',
}

const BACK_DRAWING = '<path d="M15 5l-7 7 7 7"/>';
const FORWARD_ICON =
  '<svg aria-hidden="true" class="menu-item-icon" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24" width="16"><path d="M9 5l7 7-7 7"/></svg>';
const LOCK_DRAWING = '<path d="M5 11h14v9.500H5zM8 11V8a4 4 0 0 1 8 0v3"/>';
const SENT_SUGGESTIONS = 'sent-suggestions';
const partClasses = {
  [AdminPart.MENU]: 'admin-menu',
  [AdminPart.PAGE]: 'admin-page menu-group',
} satisfies Record<AdminPart, string>;

export function hasAdminPage(): boolean {
  return menuList().querySelector('.admin-page') != null;
}

export function hideSentSuggestions(): void {
  if (storedText(StorageKey.ADMINISTRATOR) != null) {
    elementOf(SENT_SUGGESTIONS, HTMLElement).hidden = true;
  }
}

export function showAdminCounts(): void {
  for (const button of menuList().querySelectorAll<HTMLElement>('[data-counts]')) {
    const names = windowNamesIn(button.dataset.counts ?? '');
    const [firstName] = names;
    const count = unreadCountFor(names);
    const badge = button.querySelector<HTMLElement>('[data-part="menu-count"]');
    badge?.toggleAttribute('hidden', count === 0);
    badge?.replaceChildren(unreadBadgeText(count));
    badge?.setAttribute('aria-label', attentionText(count));
    if (button.dataset.opens != null) {
      button.dataset.opens = names.find((name) => unreadCountFor([name]) > 0) ?? firstName;
    }
  }
}

export function showAdminMenu(): void {
  const { canReview } = currentPermissions();
  const items = shownAdminItems();
  const settings = elementOf('menu-settings', HTMLElement);
  storeText(StorageKey.ADMINISTRATOR, canReview ? 'true' : null);
  elementOf(SENT_SUGGESTIONS, HTMLElement).hidden = canReview;
  for (const part of menuList().querySelectorAll('.admin-menu, .admin-page')) {
    part.remove();
  }
  const [first, ...others] = items;
  if (first != null && others.length === 0) {
    const lock = adminLockHtml(isOwnerProfile(currentProfile()));
    settings.append(partOf(AdminPart.MENU, itemHtml(first, lock)));
  } else if (first != null) {
    const listHtml = `${backHtml()}${items.map((item) => itemHtml(item)).join('')}`;
    settings.append(partOf(AdminPart.MENU, entryHtml(items)));
    menuList().append(partOf(AdminPart.PAGE, listHtml));
  }
  if (others.length === 0 && isAdministrationShown()) {
    showMenuPage(MenuPage.MAIN);
  }
  showAdminCounts();
}

function backHtml(): string {
  return `<button aria-label="${adminMenuTexts.back}" class="menu-back menu-item" data-element="administration-back" data-menu-page="${MenuPage.MAIN}" type="button">${iconHtml(BACK_DRAWING)}<span class="admin-item-label">${adminMenuTexts.title}</span>${adminLockHtml()}</button>`;
}

function countHtml(): string {
  return '<span class="menu-count" data-part="menu-count" hidden role="img"></span>';
}

function entryHtml(items: ReadonlyArray<AdminItem>): string {
  const names = items.flatMap(({ windows }) => windows);
  return `<button aria-haspopup="true" class="menu-item" data-counts="${names.join(' ')}" data-element="administration" data-menu-page="${MenuPage.ADMINISTRATION}" type="button">${iconHtml(LOCK_DRAWING)}<span class="admin-item-label">${adminMenuTexts.title}</span>${countHtml()}${FORWARD_ICON}</button>`;
}

function iconHtml(drawing: string): string {
  return `<svg aria-hidden="true" class="menu-item-icon" fill="none" height="19" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24" width="19">${drawing}</svg>`;
}

function itemHtml({ drawing, label, windows }: AdminItem, lock = ''): string {
  return `<button class="menu-item" data-counts="${windows.join(' ')}" data-opens="${windows.at(0) ?? ''}" type="button">${iconHtml(drawing)}<span class="admin-item-label">${label}</span>${countHtml()}${lock}</button>`;
}

function menuList(): HTMLElement {
  return elementOf('menu-list', HTMLElement);
}

function partOf(name: AdminPart, html: string): HTMLElement {
  const part = document.createElement('div');
  part.className = partClasses[name];
  part.dataset.part = name;
  part.setAttribute('aria-label', badgeText());
  part.setAttribute('role', 'group');
  part.innerHTML = html;
  return part;
}

function windowNamesIn(text: string): ReadonlyArray<WindowName> {
  const names = new Set(text.split(' '));
  return Object.values(WindowName).filter((name) => names.has(name));
}
