import { adminBadgeHtml } from '#source/client/access/admin-badge';
import { elementOf } from '#source/client/page/dom';
import { pageCopy } from '#source/client/texts/page-texts';

const HEADING_ID = 'admin-menu-heading';
const items = [
  {
    drawing:
      '<path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.500 19a5.500 5.500 0 0 1 11 0M16 5.500a3 3 0 0 1 0 5.500M17.500 14a5.500 5.500 0 0 1 4 5"/>',
    label: pageCopy.access,
    opens: 'access',
  },
  {
    drawing: '<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 1.800"/>',
    label: pageCopy.treeHistory,
    opens: 'history',
  },
];

export function showAdminMenu(isAdministrator: boolean): void {
  elementOf('menu-list', HTMLElement).querySelector('.admin-menu')?.remove();
  if (!isAdministrator) {
    return;
  }
  const group = document.createElement('div');
  group.className = 'menu-group admin-menu';
  group.setAttribute('aria-labelledby', HEADING_ID);
  group.setAttribute('role', 'group');
  group.innerHTML = `<p class="menu-heading" id="${HEADING_ID}">${adminBadgeHtml()}</p>${items.map((item) => itemHtml(item)).join('')}`;
  elementOf('menu-list', HTMLElement).append(group);
}

function itemHtml({ drawing, label, opens }: AdminItem): string {
  return `<button class="menu-item" data-opens="${opens}" type="button"><svg aria-hidden="true" fill="none" height="19" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24" width="19">${drawing}</svg><span>${label}</span></button>`;
}

type AdminItem = { drawing: string; label: string; opens: string };
