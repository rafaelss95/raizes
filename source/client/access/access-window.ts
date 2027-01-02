import { LIST_SCREEN } from '#source/client/access/access-places';
import {
  closedWindow,
  openedWindow,
  openWindows,
  showWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { AccessScreen } from '#source/client/features/access/access-screen';
import { startPreviewBar } from '#source/client/features/access/preview-bar';
import { registerScene } from '#source/client/windows/register-screen';

export function startAccess(): void {
  registerPageActions({ openAccess });
  registerScene({
    close: () => closedWindow(WindowName.ACCESS),
    name: WindowName.ACCESS,
    open: (value) => openedWindow(WindowName.ACCESS, value),
    screen: AccessScreen,
  });
  startPreviewBar();
}

function openAccess(shown = LIST_SCREEN): void {
  if (!openWindows().has(WindowName.ACCESS)) {
    showWindow(WindowName.ACCESS, shown);
  }
}
