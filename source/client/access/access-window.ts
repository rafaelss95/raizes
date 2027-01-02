import { LIST_SCREEN } from '#source/client/access/access-places';
import { openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { AccessScreen } from '#source/client/features/access/access-screen';
import { startPreviewBar } from '#source/client/features/access/preview-bar';
import { registerScreen } from '#source/client/windows/register-screen';

export function startAccess(): void {
  registerPageActions({ openAccess });
  registerScreen({ name: WindowName.ACCESS, screen: AccessScreen });
  startPreviewBar();
}

function openAccess(shown = LIST_SCREEN): void {
  if (!openWindows().has(WindowName.ACCESS)) {
    showWindow(WindowName.ACCESS, shown);
  }
}
