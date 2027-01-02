import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';

const windowsAround = [WindowName.ARCHIVE, WindowName.SEARCH, WindowName.DOCUMENT] as const;

export function openPersonOf(id: string): void {
  for (const name of windowsAround) {
    closeWindow(name);
  }
  pageAction('openPerson')(id);
  switch (viewState.view) {
    case ViewId.CANOPY:
    case ViewId.FAMILY:
    case ViewId.FAN:
      break;
    case ViewId.GENERATIONS:
      pageAction('selectPerson')(id);
      break;
    case ViewId.LINES:
    case ViewId.MAP:
    case ViewId.TREE_3D:
      break;
  }
}
