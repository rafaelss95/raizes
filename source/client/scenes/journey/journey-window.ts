import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { JourneyScreen } from '#source/client/features/journey/journey-screen';
import { focusedElement, returnFocus } from '#source/client/scenes/camera/window-motion';
import { JourneyFilm } from '#source/client/scenes/journey/journey-film';
import { buildJourney } from '#source/client/scenes/journey/journey-scene';
import { shownJourney } from '#source/client/scenes/journey/shown-journey';
import { registerScene } from '#source/client/windows/register-screen';

const SUGGESTION_DELAY_IN_MILLISECONDS = 80;
const visit: JourneyVisit = { count: 0, isOpen: false, opener: null };

export function startJourney(): void {
  registerPageActions({ openJourney });
  registerScene({
    close: closeJourney,
    name: WindowName.JOURNEY,
    open: openJourney,
    screen: JourneyScreen,
  });
}

function closeJourney(): void {
  if (!visit.isOpen) {
    return;
  }
  visit.isOpen = false;
  closedWindow(WindowName.JOURNEY);
  returnFocus(visit.opener);
}

function finishClosing(): void {
  const isFocusLost = focusedElement() === document.body;
  if (!visit.isOpen && isFocusLost) {
    returnFocus(visit.opener);
  }
}

function openJourney(): void {
  Object.assign(visit, {
    count: visit.count + 1,
    isOpen: true,
    opener: visit.isOpen ? visit.opener : focusedElement(),
  });
  shownJourney.change({
    film: new JourneyFilm(buildJourney(viewState.rootId)),
    number: visit.count,
    onClose: closeJourney,
    onGone: finishClosing,
    onPerson: (id) => {
      closeJourney();
      pageAction('openPerson')(id);
    },
    onTell: (id) => {
      closeJourney();
      setTimeout(() => pageAction('openSuggestion')(id), SUGGESTION_DELAY_IN_MILLISECONDS);
    },
  });
  openedWindow(WindowName.JOURNEY);
}

type JourneyVisit = { count: number; isOpen: boolean; opener: HTMLElement | null };
