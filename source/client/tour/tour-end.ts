import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { hideHint } from '#source/client/controls/messages';
import { tourTexts } from '#source/client/texts/tour-texts';

export function leaveTour(): void {
  closeWindow(WindowName.TOUR);
  pageAction('showNotice')(tourTexts.replay, hideHint, tourTexts.understood);
}
