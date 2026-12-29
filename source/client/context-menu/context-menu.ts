import type { Place } from '#source/client/context-menu/menu-position';
import { registerPageActions } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { isHidden } from '#source/client/context-menu/hidden';
import { startLongPress } from '#source/client/context-menu/long-press';
import { menuPosition } from '#source/client/context-menu/menu-position';
import {
  PersonAction,
  copyPersonLink,
  runPersonAction,
  viewAs,
} from '#source/client/context-menu/person-actions';
import { personOf } from '#source/client/family/family-store';
import { kinshipLabel } from '#source/client/family/kinship';
import { firstName } from '#source/client/family/names';
import { SPRING_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { currentTree } from '#source/client/scenes/tree-3d/open-tree';
import { peopleInTree3D } from '#source/client/scenes/tree-3d/tree-shape';
import { viewAsText } from '#source/client/texts/context-menu-texts';

const state: MenuState = { closing: null, focusBeforeOpening: null, personId: null };

export function startContextMenu(): void {
  registerPageActions({ copyPersonLink, viewAs });
  startLongPress({ hide: hideMenu, isOpen: isMenuOpen, open: openMenu });
  menu().addEventListener('click', onMenuClick);
  addEventListener('keydown', onKeyDown, true);
  addEventListener('resize', hideMenu);
}

function closeMenu(): void {
  const element = menu();
  if (isHidden(element) || element.classList.contains('leaving')) {
    return;
  }
  if (isMotionReduced()) {
    hideMenu();
  } else {
    element.classList.add('leaving');
    const closing = menuList().animate(
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'scale(.94)' },
      ],
      { duration: 150, easing: 'ease-in', fill: 'forwards' },
    );
    state.closing = closing;
    closing.addEventListener('finish', () => {
      if (state.closing === closing) {
        hideMenu();
        stopClosing();
      }
    });
  }
  const { activeElement } = document;
  if (activeElement instanceof HTMLElement) {
    activeElement.blur();
  }
  if (state.focusBeforeOpening?.isConnected === true) {
    state.focusBeforeOpening.focus({ preventScroll: true });
  }
}

function hideMenu(): void {
  menu().hidden = true;
}

function isMenuOpen(): boolean {
  return !isHidden(menu());
}

function menu(): HTMLElement {
  return elementOf('context-menu', HTMLElement);
}

function menuItem(action: PersonAction): HTMLElement | null {
  return menuList().querySelector<HTMLElement>(`[data-action="${action}"]`);
}

function menuList(): HTMLElement {
  return elementOf('context-menu-list', HTMLElement);
}

function nextItemIndex(key: string, current: number, itemCount: number): number | null {
  const targets = new Map([
    ['ArrowDown', (current + 1) % itemCount],
    ['ArrowUp', current <= 0 ? itemCount - 1 : current - 1],
    ['End', itemCount - 1],
    ['Home', 0],
  ]);
  return targets.get(key) ?? null;
}

function onKeyDown(event: KeyboardEvent): void {
  if (!isMenuOpen()) {
    return;
  }
  const { key } = event;
  const items = [...menuList().querySelectorAll<HTMLElement>('[data-action]:not([hidden])')];
  const { activeElement } = document;
  const current = activeElement instanceof HTMLElement ? items.indexOf(activeElement) : -1;
  const next = nextItemIndex(key, current, items.length);
  const isClosing = key === 'Escape' || key === 'Tab';
  if (!isClosing && next == null) {
    return;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  if (isClosing) {
    closeMenu();
  } else {
    items[next ?? 0]?.focus();
  }
}

function onMenuClick({ target }: Event): void {
  const name =
    target instanceof Element ? target.closest<HTMLElement>('[data-action]')?.dataset.action : null;
  const action = Object.values(PersonAction).find((candidate) => candidate === name);
  if (action != null && state.personId != null) {
    closeMenu();
    runPersonAction(action, state.personId);
  } else if (target === menu()) {
    closeMenu();
  }
}

function openMenu(id: string, point: Place): void {
  const list = menuList();
  const { activeElement } = document;
  if (!isMenuOpen()) {
    state.focusBeforeOpening = activeElement instanceof HTMLElement ? activeElement : null;
  }
  stopClosing();
  state.personId = id;
  writeMenu(id);
  menu().hidden = false;
  const area = { height: list.offsetHeight, width: list.offsetWidth };
  Object.assign(list.style, menuPosition(point, area, { height: innerHeight, width: innerWidth }));
  if (!isMotionReduced()) {
    list.animate(
      [
        { opacity: 0, transform: 'scale(.72)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 300, easing: SPRING_EASING },
    );
  }
  list.focus({ preventScroll: true });
}

function showItem(action: PersonAction, isShown: boolean): void {
  const item = menuItem(action);
  if (item != null) {
    item.hidden = !isShown;
  }
}

function stopClosing(): void {
  const { closing } = state;
  state.closing = null;
  menu().classList.remove('leaving');
  closing?.cancel();
}

function writeMenu(id: string): void {
  const { rootId } = viewState;
  elementOf('context-menu-name', HTMLElement).textContent = personOf(id).name;
  elementOf('context-menu-role', HTMLElement).textContent = kinshipLabel(rootId, id);
  const viewAsLabel = menuItem(PersonAction.VIEW_AS)?.querySelector('span');
  if (viewAsLabel != null) {
    viewAsLabel.textContent = viewAsText(firstName(id));
  }
  showItem(PersonAction.VIEW_AS, id !== rootId);
  showItem(PersonAction.KINSHIP, id !== currentStartPersonId());
  showItem(
    PersonAction.TREE_3D,
    peopleInTree3D(rootId).has(id) && currentTree()?.chosen?.id !== id,
  );
}

type MenuState = {
  closing: Animation | null;
  focusBeforeOpening: HTMLElement | null;
  personId: string | null;
};
