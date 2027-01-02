import { closedWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { DocumentScreen } from '#source/client/features/documents/document-screen';
import { openReading } from '#source/client/scenes/documents/reading-requests';
import { startPictureDecoder } from '#source/client/scenes/documents/sheet-pictures';
import { registerScene } from '#source/client/windows/register-screen';

export function startDocuments(): void {
  startPictureDecoder();
  registerPageActions({ openDocument: openReading });
  registerScene({
    close: () => closedWindow(WindowName.DOCUMENT),
    name: WindowName.DOCUMENT,
    open: openReading,
    screen: DocumentScreen,
  });
}
