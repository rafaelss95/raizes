import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Place } from '#source/client/context-menu/menu-place';
import type { PersonAction } from '#source/client/context-menu/person-action';
import { registerPageActions } from '#source/client/app/page-actions';
import { ContextMenu } from '#source/client/context-menu/context-menu';
import { panelActions, treeActions } from '#source/client/context-menu/menu-actions';
import { closeMenu, hideMenu, showMenu } from '#source/client/context-menu/menu-store';
import { viewAs } from '#source/client/context-menu/person-actions';
import { elementOf } from '#source/client/page/dom';

const state: MountState = { isMounted: false };

export function startContextMenu(): void {
  registerPageActions({
    closeContextMenu: () => flushSync(closeMenu),
    openContextMenu: (id, point) => openMenu(id, point, treeActions(id)),
    openPersonMenu: (id, point) => openMenu(id, point, panelActions(id)),
    viewAs,
  });
  addEventListener('resize', hideMenu);
  state.isMounted = false;
}

function mountMenu(): void {
  if (!state.isMounted) {
    state.isMounted = true;
    createRoot(elementOf('context-menu', HTMLElement)).render(<ContextMenu />);
  }
}

function openMenu(personId: string, point: Place, actions: ReadonlyArray<PersonAction>): void {
  showMenu({ actions, personId, point });
  mountMenu();
}

type MountState = { isMounted: boolean };
