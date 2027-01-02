import { flushSync } from 'react-dom';
import type { Place } from '#source/client/context-menu/menu-place';
import type { PersonAction } from '#source/client/context-menu/person-action';
import { registerPageActions } from '#source/client/app/page-actions';
import { showIn } from '#source/client/app/react-root';
import { panelActions, treeActions } from '#source/client/context-menu/menu-actions';
import { closeMenu, hideMenu, showMenu } from '#source/client/context-menu/menu-store';
import { viewAs } from '#source/client/context-menu/person-actions';
import { ContextMenu } from '#source/client/features/context-menu/context-menu';
import { elementOf } from '#source/client/page/dom';

export function startContextMenu(): void {
  registerPageActions({
    closeContextMenu: () => flushSync(closeMenu),
    openContextMenu: (id, point) => openMenu(id, point, treeActions(id)),
    openPersonMenu: (id, point) => openMenu(id, point, panelActions(id)),
    viewAs,
  });
  addEventListener('resize', hideMenu);
}

function openMenu(personId: string, point: Place, actions: ReadonlyArray<PersonAction>): void {
  showMenu({ actions, personId, point });
  showIn(elementOf('context-menu', HTMLElement), <ContextMenu />);
}
