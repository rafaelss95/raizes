import { openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { BookStage } from '#source/client/design-system/book-stage';
import { BookWindow } from '#source/client/features/book/book-window';
import { startPictures } from '#source/client/scenes/book-preview/tile-pictures';
import { forgetPageCounts } from '#source/client/scenes/book/book-counts';
import { bookDesk, changeBookDesk } from '#source/client/scenes/book/book-desk';
import { forgetBook, showWrittenBook } from '#source/client/scenes/book/book-making';
import { restoreSelection } from '#source/client/scenes/book/book-selection';
import { pickedPartOf } from '#source/client/scenes/book/book-types';
import { registerScreen } from '#source/client/windows/register-screen';

export function startBook(): void {
  forgetBook();
  registerPageActions({ openBook: (value = '') => showWindow(WindowName.BOOK, value) });
  registerScreen({ name: WindowName.BOOK, screen: BookWindow, shownValue: preparedValue });
}

function preparedValue(value: string): string {
  const picked: string = pickedPartOf(value) ?? '';
  const shown = openWindows().get(WindowName.BOOK);
  const isChangingPart = shown != null && shown !== picked;
  if (!isChangingPart && !bookDesk.current().isBusy) {
    prepareBook();
  }
  const isChoosing = bookDesk.current().stage === BookStage.CHOICES;
  return isChoosing ? picked : '';
}

function prepareBook(): void {
  const { rootId } = viewState;
  if (!showWrittenBook()) {
    restoreSelection();
    forgetPageCounts();
    forgetBook();
  }
  startPictures(rootId);
  changeBookDesk({ rootId, visit: bookDesk.current().visit + 1 });
}
