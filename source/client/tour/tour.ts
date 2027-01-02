import {
  closedWindow,
  closeWindow,
  openedWindow,
  openWindows,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { hideHint } from '#source/client/controls/messages';
import { TourScreen } from '#source/client/features/tour/tour-screen';
import { isCanopyView } from '#source/client/page/areas';
import { rememberTour } from '#source/client/tour/tour-memory';
import { tourSteps } from '#source/client/tour/tour-steps';
import { registerScene } from '#source/client/windows/register-screen';

export function startTour(): void {
  registerPageActions({ openTour });
  registerScene({ close: closeTour, name: WindowName.TOUR, open: openTour, screen: TourScreen });
}

function closeSheet(): void {
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
    pageAction('updateHighlight')();
  }
}

function closeTour(): void {
  if (openWindows().has(WindowName.TOUR)) {
    closedWindow(WindowName.TOUR);
    closeSheet();
    rememberTour();
  }
}

function openTour(): void {
  if (openWindows().has(WindowName.TOUR)) {
    return;
  }
  hideHint();
  closeWindow(WindowName.FILTERS);
  closeSheet();
  if (isCanopyView()) {
    pageAction('focusRoot')();
  } else {
    pageAction('switchView')(ViewId.CANOPY, true);
  }
  if (tourSteps().length > 0) {
    openedWindow(WindowName.TOUR);
  }
}
