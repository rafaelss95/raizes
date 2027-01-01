import { loadRole } from '#source/client/access/access-client';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import {
  closedWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import {
  hasAdminPage,
  hideSentSuggestions,
  showAdminMenu,
} from '#source/client/controls/admin-menu';
import { closestElement, ignoreFailure, isInside } from '#source/client/controls/elements';
import {
  isAdministrationShown,
  MenuPage,
  menuPageOrNull,
  showMenuPage,
} from '#source/client/controls/menu-page';
import { showRole } from '#source/client/controls/shown-role';
import { markSeen } from '#source/client/notifications/notification-store';
import { elementOf } from '#source/client/page/dom';
import { menuCopy } from '#source/client/texts/controls-texts';
import { hasManagement } from '#source/infrastructure/profile-permissions';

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
    if (event.key !== 'Escape' || !menu.classList.contains(OPEN_CLASS)) {
      return;
    }
    if (isAdministrationShown()) {
      turnTo(MenuPage.MAIN);
    } else {
      setMenuOpen(false);
      button.focus();
    }
  });
  menu.addEventListener('click', (event) => {
    const page = menuPageOrNull(closestElement(event, '[data-menu-page]')?.dataset.menuPage);
    if (page != null) {
      turnTo(page);
      return;
    }
    const item = closestElement(event, '.menu-item');
    if (item != null) {
      setMenuOpen(false);
      button.focus({ preventScroll: true });
      const { counts, opens = '' } = item.dataset;
      openItem(opens);
      if (counts != null) {
        seeNews(opens).catch(ignoreFailure);
      }
    }
  });
  registerWindow(WindowName.ADMINISTRATION, {
    close: () => {
      turnTo(MenuPage.MAIN);
    },
    open: () => {
      openAdministration().catch(ignoreFailure);
    },
  });
  hideSentSuggestions();
  showAdministration().catch(ignoreFailure);
}

async function openAdministration(): Promise<void> {
  openedWindow(WindowName.ADMINISTRATION);
  if (!hasAdminPage()) {
    await showAdministration();
  }
  if (!openWindows().has(WindowName.ADMINISTRATION)) {
    return;
  }
  if (hasAdminPage()) {
    setMenuOpen(true);
    turnTo(MenuPage.ADMINISTRATION);
  } else {
    closedWindow(WindowName.ADMINISTRATION);
  }
}

function openItem(name: string): void {
  const open = openers.get(name);
  if (open == null) {
    elementOf(name, HTMLElement).click();
  } else {
    open();
  }
}

async function seeNews(name: string): Promise<void> {
  const saving = markSeen([name]);
  pageAction('showNews')();
  await saving;
  pageAction('showNews')();
}

function setMenuOpen(isOpen: boolean): void {
  const button = elementOf('menu-button', HTMLElement);
  const label = isOpen ? menuCopy.close : menuCopy.open;
  elementOf('menu', HTMLElement).classList.toggle(OPEN_CLASS, isOpen);
  if (!isOpen && isAdministrationShown()) {
    showMenuPage(MenuPage.MAIN);
  }
  button.dataset.label = label;
  button.setAttribute('aria-expanded', String(isOpen));
  button.setAttribute('aria-label', label);
  if (isOpen) {
    button.classList.remove('news');
    storeText(StorageKey.MENU, dayKey(new Date()));
  }
}

async function showAdministration(): Promise<void> {
  const { failure, permissions } = await loadRole();
  if (failure == null && (hasManagement(permissions) || !permissions.canSend)) {
    showRole();
  } else if (failure == null) {
    showAdminMenu();
  }
}

function turnTo(page: MenuPage): void {
  const focused = {
    [MenuPage.ADMINISTRATION]: 'administration-back',
    [MenuPage.MAIN]: 'administration',
  } satisfies Record<MenuPage, string>;
  showMenuPage(page);
  elementOf('menu', HTMLElement)
    .querySelector<HTMLElement>(`[data-element="${focused[page]}"]`)
    ?.focus({ preventScroll: true });
}
