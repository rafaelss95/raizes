import { closedWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { DocumentScreen } from '#source/client/features/documents/document-screen';
import { openReading, readingRequests } from '#source/client/scenes/documents/reading-requests';
import { sessionOf } from '#source/client/scenes/documents/reading-session';
import { startPictureDecoder } from '#source/client/scenes/documents/sheet-pictures';
import { registerScene } from '#source/client/windows/register-screen';

export function startDocuments(): void {
  startPictureDecoder();
  readingRequests.subscribe(askPicture);
  registerPageActions({ openDocument: openReading });
  registerScene({
    close: () => closedWindow(WindowName.DOCUMENT),
    name: WindowName.DOCUMENT,
    open: openReading,
    screen: DocumentScreen,
  });
}

function askPicture(): void {
  const request = readingRequests.current();
  if (request != null) {
    sessionOf(request)?.askPicture();
  }
}
