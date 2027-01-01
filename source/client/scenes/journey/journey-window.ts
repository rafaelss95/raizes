import '#source/client/styles/journey.css';
import type { JourneyElements } from '#source/client/scenes/journey/journey-page';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { elementOf } from '#source/client/page/dom';
import { addCameraGestures } from '#source/client/scenes/camera/camera-gestures';
import {
  closestElement,
  fadeIn,
  fadeOut,
  focusedElement,
  isShown,
  returnFocus,
} from '#source/client/scenes/camera/window-motion';
import { JourneyFilm } from '#source/client/scenes/journey/journey-film';
import { journeyElements, placeButtonsHtml } from '#source/client/scenes/journey/journey-page';
import { buildJourney } from '#source/client/scenes/journey/journey-scene';
import { clearAnimatedText } from '#source/client/scenes/opening/animated-text';
import { journeyTexts } from '#source/client/texts/journey-texts';

const SUGGESTION_DELAY_IN_MILLISECONDS = 80;

export function startJourney(): void {
  const elements = journeyElements();
  const windowElement: JourneyWindow = {
    elements,
    film: new JourneyFilm(elements),
    focusBefore: null,
  };
  const open = (): void => openJourney(windowElement);
  registerPageActions({ openJourney: open });
  registerWindow(WindowName.JOURNEY, { close: () => closeJourney(windowElement), open });
  listenToCanvas(windowElement);
  listenToButtons(windowElement);
}

function closeJourney({ elements, film, focusBefore }: JourneyWindow): void {
  const { viewer } = elements;
  if (!isShown(viewer) || !film.isOpen) {
    return;
  }
  film.close();
  closedWindow(WindowName.JOURNEY);
  fadeOut(viewer, 260, () => {
    if (!film.isOpen) {
      viewer.hidden = true;
    }
  });
  returnFocus(focusBefore);
}

function listenToButtons(windowElement: JourneyWindow): void {
  const { elements, film } = windowElement;
  const { skip, viewer } = elements;
  elementOf('journey-close', HTMLElement).addEventListener('click', () =>
    closeJourney(windowElement),
  );
  skip.addEventListener('click', () => film.skip());
  viewer.addEventListener('click', (event) => {
    const place = closestElement(event, '[data-place]');
    const personId = closestElement(event, '[data-person]')?.dataset.person;
    const toldId = closestElement(event, '[data-tell]')?.dataset.tell;
    if (place?.dataset.place != null) {
      togglePlace(film, place, place.dataset.place);
    } else if (personId != null) {
      closeJourney(windowElement);
      pageAction('openPerson')(personId);
    } else if (toldId != null) {
      closeJourney(windowElement);
      setTimeout(() => pageAction('openSuggestion')(toldId), SUGGESTION_DELAY_IN_MILLISECONDS);
    }
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && isShown(viewer)) {
        event.stopImmediatePropagation();
        closeJourney(windowElement);
      }
    },
    true,
  );
}

function listenToCanvas({ elements, film }: JourneyWindow): void {
  addCameraGestures(elements.canvas, {
    camera: () => film.camera,
    change: (camera) => film.moveTo(camera),
    limits: () => film.limits(),
    tap: (point) => {
      const placeId = film.placeAt(point);
      if (placeId != null) {
        film.choosePlace(placeId);
      }
    },
  });
  new ResizeObserver(() => film.measure()).observe(elements.canvas);
}

function openJourney(windowElement: JourneyWindow): void {
  const { elements, film } = windowElement;
  const { places, sentence, skip, title, viewer } = elements;
  const scene = buildJourney(viewState.rootId);
  Object.assign(windowElement, { focusBefore: focusedElement() });
  clearAnimatedText(title);
  clearAnimatedText(sentence);
  places.innerHTML = placeButtonsHtml(scene);
  places.scrollLeft = 0;
  viewer.classList.remove('arrived');
  skip.textContent = journeyTexts.skip;
  viewer.hidden = false;
  openedWindow(WindowName.JOURNEY);
  viewer.focus({ preventScroll: true });
  film.open(scene);
  fadeIn(viewer, 420);
}

function togglePlace(film: JourneyFilm, button: HTMLElement, placeId: string): void {
  if (button.getAttribute('aria-pressed') === 'true') {
    film.leavePlace();
  } else {
    film.choosePlace(placeId);
  }
}

type JourneyWindow = {
  elements: JourneyElements;
  film: JourneyFilm;
  focusBefore: HTMLElement | null;
};
