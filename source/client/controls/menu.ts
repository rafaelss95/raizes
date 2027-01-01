import { loadRole } from '#source/client/access/access-client';
import { showAdminMarks } from '#source/client/access/admin-badge';
import { showEditRight } from '#source/client/access/edit-right';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { hideSentSuggestions, showAdminMenu } from '#source/client/controls/admin-menu';
import { closestElement, ignoreFailure, isInside } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { menuCopy } from '#source/client/texts/controls-texts';

const DATE_PART_LENGTH = 2;
const OPEN_CLASS = 'open-state';
const openers = new Map<string, () => void>([
  [
    'access',
    (): void => {
      pageAction('openAccess')();
    },
  ],
  [
    'alerts',
    (): void => {
      pageAction('openAlerts')();
    },
  ],
  [
    'appearance',
    (): void => {
      pageAction('openAppearance')();
    },
  ],
  [
    'archive',
    (): void => {
      pageAction('openArchive')();
    },
  ],
  [
    'backups',
    (): void => {
      pageAction('openBackups')();
    },
  ],
  [
    'dates',
    (): void => {
      pageAction('openDates')();
    },
  ],
  [
    'book',
    (): void => {
      pageAction('openBook')();
    },
  ],
  [
    'discoveries',
    (): void => {
      pageAction('openDiscoveries')();
    },
  ],
  [
    'export',
    (): void => {
      pageAction('openExport')();
    },
  ],
  [
    'failures',
    (): void => {
      pageAction('openFailures')();
    },
  ],
  [
    'history',
    (): void => {
      pageAction('openHistory')();
    },
  ],
  [
    'journey',
    (): void => {
      pageAction('openJourney')();
    },
  ],
  [
    'kinship',
    (): void => {
      pageAction('openKinship')(null);
    },
  ],
  [
    'opening',
    (): void => {
      pageAction('showOpening')(() => {
        setMenuOpen(false);
      });
    },
  ],
  [
    'people',
    (): void => {
      pageAction('openPeople')();
    },
  ],
  [
    'progress',
    (): void => {
      pageAction('openProgress')();
    },
  ],
  [
    'proposal',
    (): void => {
      pageAction('openProposal')();
    },
  ],
  [
    'questions',
    (): void => {
      pageAction('openQuestions')();
    },
  ],
  [
    'recollection',
    (): void => {
      pageAction('openRecollection')();
    },
  ],
  [
    'start',
    (): void => {
      pageAction('openStartPicker')();
    },
  ],
  [
    'stories',
    (): void => {
      pageAction('openStories')();
    },
  ],
  [
    'suggestions',
    (): void => {
      pageAction('openSuggestions')();
    },
  ],
  [
    'timeline',
    (): void => {
      pageAction('openTimeline')();
    },
  ],
  [
    'tour',
    (): void => {
      pageAction('openTour')();
    },
  ],
  [
    'tree3D',
    (): void => {
      pageAction('openTree3D')(null);
    },
  ],
  [
    'week-summary',
    (): void => {
      pageAction('openWeekSummary')();
    },
  ],
]);

export function dayKey(date: Date): string {
  const day = String(date.getDate()).padStart(DATE_PART_LENGTH, '0');
  const month = String(date.getMonth() + 1).padStart(DATE_PART_LENGTH, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

export function startMenu(): void {
  const button = elementOf('menu-button', HTMLElement);
  const menu = elementOf('menu', HTMLElement);
  button.addEventListener('click', () => {
    setMenuOpen(!menu.classList.contains(OPEN_CLASS));
  });
  document.addEventListener('pointerdown', (event) => {
    if (!isInside(menu, event)) {
      setMenuOpen(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains(OPEN_CLASS)) {
      setMenuOpen(false);
      button.focus();
    }
  });
  menu.addEventListener('click', (event) => {
    const item = closestElement(event, '.menu-item');
    if (item != null) {
      setMenuOpen(false);
      button.focus({ preventScroll: true });
      openItem(item.dataset.opens ?? '');
    }
  });
  hideSentSuggestions();
  showAdministration().catch(ignoreFailure);
}

function openItem(name: string): void {
  const open = openers.get(name);
  if (open == null) {
    elementOf(name, HTMLElement).click();
  } else {
    open();
  }
}

function setMenuOpen(isOpen: boolean): void {
  const button = elementOf('menu-button', HTMLElement);
  const label = isOpen ? menuCopy.close : menuCopy.open;
  elementOf('menu', HTMLElement).classList.toggle(OPEN_CLASS, isOpen);
  button.dataset.label = label;
  button.setAttribute('aria-expanded', String(isOpen));
  button.setAttribute('aria-label', label);
  if (isOpen) {
    button.classList.remove('news');
    storeText(StorageKey.MENU, dayKey(new Date()));
  }
}

async function showAdministration(): Promise<void> {
  const role = await loadRole();
  const { failure, isAdministrator } = role;
  if (failure != null) {
    return;
  }
  showAdminMenu(role);
  showEditRight(viewState.selectedId);
  document.documentElement.toggleAttribute('data-is-owner', role.isOwner);
  showAdminMarks();
  if (isAdministrator && viewState.selectedId != null) {
    pageAction('renderPanel')();
  }
}
