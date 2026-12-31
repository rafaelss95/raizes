import '#source/client/styles/tour.css';
import type { TourElements } from '#source/client/tour/tour-markup';
import type { Box } from '#source/client/tour/tour-placement';
import type { StepMaker, TourStep } from '#source/client/tour/tour-steps';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { isHidden } from '#source/client/controls/elements';
import { hideHint } from '#source/client/controls/messages';
import { focusDialog, returnFocus } from '#source/client/dialogs/dialog-focus';
import { isCanopyView, viewportElement } from '#source/client/page/areas';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { moveFocusInside } from '#source/client/scenes/camera/dialog-motion';
import { tourTexts } from '#source/client/texts/tour-texts';
import { newTourElements, writeTourText } from '#source/client/tour/tour-markup';
import { rememberTour } from '#source/client/tour/tour-memory';
import { approachedBox, lightBox, notePlace, NoteSide } from '#source/client/tour/tour-placement';
import { tourSteps } from '#source/client/tour/tour-steps';

const LIT_CLASS = 'lit';
const READY_CLASS = 'ready';
const tour: Tour = {
  frame: 0,
  index: 0,
  lastFrame: 0,
  light: { bottom: 0, left: 0, right: 0, top: 0 },
  step: null,
  steps: [],
};

export function startTour(): void {
  const elements = newTourElements();
  const open = (): void => {
    openTour(elements);
  };
  registerPageActions({ openTour: open });
  registerWindow(WindowName.TOUR, {
    close: () => {
      closeTour(elements);
    },
    open,
  });
  elements.next.addEventListener('click', () => {
    goForward(elements);
  });
  elements.light.addEventListener('click', () => {
    touchLight(elements);
  });
  elements.skip.addEventListener('click', () => {
    leaveTour(elements);
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (!isHidden(elements.tour)) {
        answerKey(elements, event);
      }
    },
    { capture: true },
  );
}

function answerKey(elements: TourElements, event: KeyboardEvent): void {
  event.stopPropagation();
  switch (event.key) {
    case 'Enter':
      if (document.activeElement === elements.note) {
        goForward(elements);
      }
      break;
    case 'Escape':
      leaveTour(elements);
      break;
    case 'Tab':
      moveFocusInside(elements.note, event);
      break;
  }
}

function closeSheet(): void {
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
    pageAction('updateHighlight')();
  }
}

function closeTour(elements: TourElements): void {
  const { note } = elements;
  if (isHidden(elements.tour)) {
    return;
  }
  cancelAnimationFrame(tour.frame);
  elements.tour.toggleAttribute('hidden', true);
  elements.tour.classList.remove(LIT_CLASS);
  note.classList.remove(READY_CLASS);
  closedWindow(WindowName.TOUR);
  closeSheet();
  returnFocus(note);
  rememberTour();
}

function drawFrame(elements: TourElements, now: number): void {
  const elapsed = now - tour.lastFrame;
  tour.lastFrame = now;
  if (isHidden(elementOf('opening', HTMLElement))) {
    followTarget(elements, elapsed);
  }
  if (!isHidden(elements.tour)) {
    keepDrawing(elements);
  }
}

function followTarget(elements: TourElements, elapsed: number): void {
  const target = tour.step?.target()?.getBoundingClientRect() ?? null;
  if (target == null) {
    goBack(elements);
    return;
  }
  const goal = lightBox(target, { height: innerHeight, width: innerWidth });
  const light = isMotionReduced() ? goal : approachedBox(tour.light, goal, elapsed);
  placeLight(elements, light);
  placeNote(elements, goal);
  tour.light = light;
  elements.tour.classList.add(LIT_CLASS);
  if (light === goal) {
    elements.note.classList.add(READY_CLASS);
  }
}

function goBack(elements: TourElements): void {
  if (tour.index === 0) {
    closeTour(elements);
  } else {
    showStep(elements, tour.index - 1);
  }
}

function goForward(elements: TourElements): void {
  const { index, step, steps } = tour;
  if (index + 1 < steps.length) {
    step?.onNext?.();
    showStep(elements, index + 1);
    return;
  }
  leaveTour(elements);
  step?.onNext?.();
}

function keepDrawing(elements: TourElements): void {
  tour.frame = requestAnimationFrame((now) => {
    drawFrame(elements, now);
  });
}

function leaveTour(elements: TourElements): void {
  closeTour(elements);
  pageAction('showNotice')(tourTexts.replay, hideHint, tourTexts.understood);
}

function openTour(elements: TourElements): void {
  if (!isHidden(elements.tour)) {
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
  const steps = tourSteps();
  if (steps.length === 0) {
    return;
  }
  const light = { bottom: innerHeight, left: 0, right: innerWidth, top: 0 };
  Object.assign(tour, { lastFrame: performance.now(), light, steps });
  elements.tour.toggleAttribute('hidden', false);
  openedWindow(WindowName.TOUR);
  focusDialog(elements.note);
  showStep(elements, 0);
  keepDrawing(elements);
}

function placeLight(elements: TourElements, { bottom, left, right, top }: Box): void {
  Object.assign(elements.light.style, {
    height: `${String(bottom - top)}px`,
    left: `${String(left)}px`,
    top: `${String(top)}px`,
    width: `${String(right - left)}px`,
  });
}

function placeNote({ area, note }: TourElements, light: Box): void {
  const { left, pointer, side, top } = notePlace({
    area: area.getBoundingClientRect(),
    light,
    note: { height: note.offsetHeight, width: note.offsetWidth },
  });
  Object.assign(note.style, {
    left: `${String(Math.round(left))}px`,
    top: `${String(Math.round(top))}px`,
  });
  note.style.setProperty('--pointer', `${String(Math.round(pointer))}px`);
  note.classList.toggle('above', side === NoteSide.ABOVE);
  note.classList.toggle('below', side === NoteSide.BELOW);
}

function revealTarget({ target }: TourStep): void {
  const element = target();
  const viewport = viewportElement();
  if (viewport.contains(element)) {
    viewport.scrollIntoView({ block: 'nearest' });
  } else {
    element?.scrollIntoView({ block: 'center' });
  }
}

function showStep(elements: TourElements, index: number): void {
  const step = tour.steps[index]?.() ?? null;
  if (step == null) {
    return;
  }
  Object.assign(tour, { index, step });
  elements.note.classList.remove(READY_CLASS);
  writeTourText(elements, step, { count: tour.steps.length, index });
  revealTarget(step);
  if (!elements.note.contains(document.activeElement)) {
    elements.note.focus({ preventScroll: true });
  }
}

function touchLight(elements: TourElements): void {
  const onTouch = tour.step?.onTouch;
  if (onTouch == null) {
    goForward(elements);
  } else {
    closeTour(elements);
    onTouch();
  }
}

type Tour = {
  frame: number;
  index: number;
  lastFrame: number;
  light: Box;
  step: TourStep | null;
  steps: ReadonlyArray<StepMaker>;
};
