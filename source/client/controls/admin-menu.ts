import { adminLockHtml, badgeText } from '#source/client/access/admin-badge';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { elementOf } from '#source/client/page/dom';
import { pageCopy } from '#source/client/texts/page-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';

const ownerItems = new Set(['access', 'proposal']);
const SENT_SUGGESTIONS = 'sent-suggestions';
const items = [
  {
    drawing:
      '<path d="M3 13h5l1.500 3h5l1.500-3h5"/><path d="M5.500 5h13L21 13v5a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18v-5z"/>',
    label: suggestionsTexts.received,
    opens: 'suggestions',
  },
  {
    drawing:
      '<path d="M13.500 3H6.500A1.500 1.500 0 0 0 5 4.500v15A1.500 1.500 0 0 0 6.500 21h11a1.500 1.500 0 0 0 1.500-1.500V8.500zM13.500 3v5.500H19M8.500 14.500l2.500 2.500 4.500-5"/>',
    label: pageCopy.reviewDocument,
    opens: 'proposal',
  },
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

export function hideSentSuggestions(): void {
  if (storedText(StorageKey.ADMINISTRATOR) != null) {
    elementOf(SENT_SUGGESTIONS, HTMLElement).hidden = true;
  }
}

export function showAdminMenu({ isAdministrator, isOwner }: ShownRole): void {
  storeText(StorageKey.ADMINISTRATOR, isAdministrator ? 'true' : null);
  elementOf(SENT_SUGGESTIONS, HTMLElement).hidden = isAdministrator;
  elementOf('menu-list', HTMLElement).querySelector('.admin-menu')?.remove();
  if (!isAdministrator) {
    return;
  }
  const group = document.createElement('div');
  group.className = 'menu-group admin-menu';
  group.setAttribute('aria-label', badgeText());
  group.setAttribute('role', 'group');
  group.innerHTML = items
    .flatMap((item) => (isOwner || !ownerItems.has(item.opens) ? [itemHtml(item)] : []))
    .join('');
  elementOf('menu-list', HTMLElement).append(group);
}

function itemHtml({ drawing, label, opens }: AdminItem): string {
  return `<button class="menu-item" data-opens="${opens}" type="button"><svg aria-hidden="true" fill="none" height="19" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24" width="19">${drawing}</svg><span class="admin-item-label">${label}</span>${adminLockHtml(ownerItems.has(opens))}</button>`;
}

type AdminItem = { drawing: string; label: string; opens: string };

type ShownRole = { isAdministrator: boolean; isOwner: boolean };
