import { canManageAccess, openAccessDialog } from '#source/client/access/access-dialog';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure, isInside } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { menuCopy } from '#source/client/texts/controls-texts';

const DATE_PART_LENGTH = 2;
const OPEN_CLASS = 'open-state';
const openers = new Map<string, () => void>([
  ['access', openAccess],
  [
    'birthdays',
    (): void => {
      pageAction('openBirthdays')();
    },
  ],
  [
    'documents',
    (): void => {
      pageAction('openDocumentList')();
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
    'share',
    (): void => {
      pageAction('openShare')();
    },
  ],
  [
    'start',
    (): void => {
      pageAction('openStartPicker')();
    },
  ],
  [
    'timeline',
    (): void => {
      pageAction('openTimeline')();
    },
  ],
  [
    'tree3D',
    (): void => {
      pageAction('openTree3D')(null);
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
  for (const item of menu.querySelectorAll<HTMLElement>('.menu-item')) {
    item.addEventListener('click', () => {
      setMenuOpen(false);
      openItem(item.dataset.opens ?? '');
    });
  }
  showAccessItem().catch(ignoreFailure);
}

function openAccess(): void {
  elementOf('menu-button', HTMLElement).focus();
  openAccessDialog();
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

async function showAccessItem(): Promise<void> {
  elementOf('access-item', HTMLElement).hidden = !(await canManageAccess());
}
