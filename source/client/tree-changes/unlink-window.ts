import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { UnlinkScreen } from '#source/client/features/tree-changes/unlink-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startUnlink(): void {
  registerPageActions({ openUnlink: (personId) => showWindow(WindowName.UNLINK, personId) });
  registerScreen({ name: WindowName.UNLINK, screen: UnlinkScreen });
}
