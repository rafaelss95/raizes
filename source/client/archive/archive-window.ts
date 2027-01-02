import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ArchiveScreen } from '#source/client/features/archive/archive-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startArchive(): void {
  registerPageActions({ openArchive: (value = '') => showWindow(WindowName.ARCHIVE, value) });
  registerScreen({ name: WindowName.ARCHIVE, screen: ArchiveScreen });
}
