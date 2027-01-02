import type { FramePace } from '#source/client/scenes/camera/frame-pace';
import type { OpeningElements } from '#source/client/scenes/opening/opening-elements';
import type { OpeningScene, OpeningStage } from '#source/client/scenes/opening/opening-types';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import {
  closedWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { ViewId, viewState } from '#source/client/app/view-state';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { drawingScale } from '#source/client/scenes/camera/canvas-frame';
import { adjustedPace, filmSeconds } from '#source/client/scenes/camera/frame-pace';
import {
  afterAnimation,
  isShown,
  moveFocusInside,
} from '#source/client/scenes/camera/window-motion';
import {
  clearAnimatedText,
  SMOOTH_EASING,
  writeAnimatedText,
} from '#source/client/scenes/opening/animated-text';
import { drawOpeningFrame } from '#source/client/scenes/opening/opening-drawing';
import { openingElements } from '#source/client/scenes/opening/opening-elements';
import { measuredFooter } from '#source/client/scenes/opening/opening-measure';
import { NarrationStage, openingNarration } from '#source/client/scenes/opening/opening-narration';
import {
  followPath,
  nameFirstPath,
  windowPaths,
} from '#source/client/scenes/opening/opening-paths';
import { buildOpeningScene } from '#source/client/scenes/opening/opening-scene';
import { openingGlowOpacity } from '#source/client/scenes/opening/opening-view';
import { focusWindow, returnFocus } from '#source/client/windows/window-focus';

const ARRIVAL_DELAY_IN_MILLISECONDS = 260;
const LARGEST_FOOTER = 0.6;
const MARK_FADE_IN_MILLISECONDS = 520;
const MARK_TIME_IN_MILLISECONDS = 3500;
const PHONE_WIDTH_IN_PIXELS = 720;
const SEEN_TEXT = 'seen';
const STILL_TIME_AFTER_ARRIVAL_IN_SECONDS = 3;
const film: OpeningFilm = {
  arrivalTimer: 0,
  elapsed: 0,
  footer: null,
  lastFrame: 0,
  leaving: null,
  markTimer: 0,
  onClose: null,
  pace: { sharpness: 2, slowFrameCount: 0 },
  request: 0,
  scene: null,
};

export function closeOpening(view: ViewId | null = null): void {
  leaveOpening(() => {
    if (view != null || !isMotionReduced()) {
      enterTree(view);
    }
    returnFocus(openingElements().opening);
    film.onClose?.();
  });
}

function leaveOpening(arrive: () => void): void {
  const elements = openingElements();
  const { opening } = elements;
  if (!isShown(opening) || film.leaving != null) {
    return;
  }
  closedWindow(WindowName.OPENING);
  if (isMotionReduced()) {
    finishOpening(elements);
    arrive();
    return;
  }
  const place = `${String(opening.clientWidth / 2)}px ${String(opening.clientHeight * 0.7)}px`;
  const animation = opening.animate(
    [{ clipPath: `circle(150% at ${place})` }, { clipPath: `circle(0% at ${place})` }],
    { duration: 820, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' },
  );
  film.leaving = animation;
  const finish = (): void => {
    if (film.leaving === animation) {
      finishOpening(elements);
      animation.cancel();
    }
  };
  afterAnimation(animation, finish).catch(finish);
  film.arrivalTimer = Number(setTimeout(arrive, ARRIVAL_DELAY_IN_MILLISECONDS));
}

export function openingPersonId(): string | null {
  return isShown(elementOf('opening', HTMLElement)) ? (film.scene?.id ?? null) : null;
}

export function showOpening(onClose: () => void): void {
  const elements = openingElements();
  const { canvas, mark, opening } = elements;
  prepareOpening(elements, onClose);
  if (isMotionReduced()) {
    showEnd(elements);
  } else {
    canvas.width = canvas.clientWidth;
    mark.hidden = false;
    waitForMark(elements, performance.now());
  }
  focusWindow(opening);
}

function showPaths(onClose: () => void): void {
  const elements = openingElements();
  prepareOpening(elements, onClose);
  showEnd(elements);
  focusWindow(elements.opening);
}

function prepareOpening(elements: OpeningElements, onClose: () => void): void {
  const { caption, end, extra, opening, sentence } = elements;
  const id = currentStartPersonId();
  stopLeaving();
  opening.hidden = false;
  openedWindow(WindowName.OPENING);
  film.footer = measuredFooter(elements, id);
  const scene = buildOpeningScene(id, openingStage(elements));
  Object.assign(film, { elapsed: 0, lastFrame: performance.now(), onClose, scene });
  nameFirstPath(elements, scene);
  for (const element of [caption, extra, sentence]) {
    clearAnimatedText(element);
  }
  end.hidden = true;
  end.classList.remove('ready');
  opening.style.clipPath = '';
  storeText(StorageKey.OPENING, SEEN_TEXT);
  if (!isMotionReduced()) {
    opening.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420 });
  }
}

export function startOpening(): void {
  const elements = openingElements();
  registerPageActions({ showOpening, showPaths });
  registerWindow(WindowName.OPENING, {
    close: closeOpening,
    open: () => showOpening(pageAction('showHint')),
  });
  elementOf('opening-skip', HTMLElement).addEventListener('click', () => {
    skipFilm(elements);
    elements.opening.focus({ preventScroll: true });
  });
  elements.enter.addEventListener('click', () => closeOpening(ViewId.CANOPY));
  for (const path of windowPaths) {
    elementOf(path.buttonId, HTMLElement).addEventListener('click', () =>
      leaveOpening(() => followPath(path, () => showPaths(film.onClose ?? pageAction('showHint')))),
    );
  }
  document.addEventListener(
    'keydown',
    (event) => {
      if (!isShown(elements.opening) || film.leaving != null || isExportOpen()) {
        return;
      }
      if (event.key === 'Tab') {
        moveFocusInside(elements.opening, event);
      } else if (event.key === 'Escape' && isAtEnd(elements)) {
        closeOpening();
      } else if (event.key === 'Escape') {
        skipFilm(elements);
      }
    },
    { capture: true },
  );
  new ResizeObserver(() => rebuildOpening(elements)).observe(elements.opening);
}

function isExportOpen(): boolean {
  return openWindows().has(WindowName.EXPORT);
}

function enterTree(view: ViewId | null): void {
  if (view == null || view === viewState.view) {
    pageAction('enterView')();
  } else {
    pageAction('switchView')(view, true);
  }
}

function finishOpening({ mark, opening }: OpeningElements): void {
  cancelAnimationFrame(film.request);
  Object.assign(mark, { hidden: true });
  Object.assign(opening, { hidden: true });
  film.scene = null;
  film.leaving = null;
}

function narrate(elements: OpeningElements, scene: OpeningScene, time: number): void {
  const { caption, end, extra, number, sentence } = elements;
  const narration = openingNarration(scene, time);
  writeAnimatedText(caption, narration.caption);
  const { stage } = narration;
  const isGreeting = stage === NarrationStage.GREETING;
  end.hidden = isGreeting;
  if (isGreeting) {
    return;
  }
  writeCount(number, narration.ancestorCount);
  writeAnimatedText(sentence, narration.sentence);
  const isReady = stage === NarrationStage.READY;
  const isOver = isReady || stage === NarrationStage.FINISHED;
  number.classList.toggle('lit', isOver && narration.ancestorCount != null);
  extra.classList.toggle('countdown', stage === NarrationStage.COUNTING);
  writeAnimatedText(extra, narration.extra);
  end.classList.toggle('ready', isReady);
}

function openingStage({ canvas, opening }: OpeningElements): OpeningStage {
  const height = opening.clientHeight || innerHeight;
  const width = opening.clientWidth || innerWidth;
  const footer = film.footer ?? (width > PHONE_WIDTH_IN_PIXELS ? 226 : 206);
  return {
    canvas,
    footer: Math.min(footer, height * LARGEST_FOOTER),
    height,
    scale: drawingScale(film.pace.sharpness),
    top: 58,
    width,
  };
}

function rebuildOpening(elements: OpeningElements): void {
  if (film.scene == null || !isShown(elements.opening)) {
    return;
  }
  const { id } = film.scene;
  film.footer = measuredFooter(elements, id);
  const stage = openingStage(elements);
  film.scene = buildOpeningScene(id, stage);
  if (isMotionReduced()) {
    const time = film.scene.arrival + STILL_TIME_AFTER_ARRIVAL_IN_SECONDS;
    drawOpeningFrame(film.scene, time, stage);
  }
}

function runOpening(elements: OpeningElements, now: number): void {
  if (film.scene == null) {
    return;
  }
  const elapsed = now - film.lastFrame;
  film.pace = adjustedPace(film.pace, elapsed);
  film.elapsed += filmSeconds(elapsed);
  film.lastFrame = now;
  showFrame(elements, film.scene, film.elapsed);
  film.request = requestAnimationFrame((next) => runOpening(elements, next));
}

function showFrame(elements: OpeningElements, scene: OpeningScene, time: number): void {
  drawOpeningFrame(scene, time, openingStage(elements));
  const { style } = elements.glow;
  style.opacity = openingGlowOpacity(scene, time).toFixed(3);
  narrate(elements, scene, time);
}

function isAtEnd({ end }: OpeningElements): boolean {
  return isShown(end) && end.classList.contains('ready');
}

function showEnd(elements: OpeningElements): void {
  const { scene } = film;
  if (scene == null) {
    return;
  }
  cancelAnimationFrame(film.request);
  clearTimeout(film.markTimer);
  Object.assign(elements.mark, { hidden: true });
  film.elapsed = scene.arrival + STILL_TIME_AFTER_ARRIVAL_IN_SECONDS;
  film.lastFrame = performance.now();
  showFrame(elements, scene, film.elapsed);
  if (!isMotionReduced()) {
    film.request = requestAnimationFrame((now) => runOpening(elements, now));
  }
}

function skipFilm(elements: OpeningElements): void {
  if (film.leaving == null && !isAtEnd(elements)) {
    showEnd(elements);
  }
}

function stopLeaving(): void {
  const { leaving } = film;
  film.leaving = null;
  clearTimeout(film.arrivalTimer);
  clearTimeout(film.markTimer);
  cancelAnimationFrame(film.request);
  leaving?.cancel();
}

function waitForMark(elements: OpeningElements, beginning: number): void {
  film.request = requestAnimationFrame((now) => {
    if (film.scene == null) {
      return;
    }
    if (now - beginning < MARK_TIME_IN_MILLISECONDS) {
      waitForMark(elements, beginning);
      return;
    }
    const { mark } = elements;
    film.markTimer = Number(
      setTimeout(() => {
        mark.hidden = true;
      }, MARK_FADE_IN_MILLISECONDS),
    );
    film.lastFrame = now;
    runOpening(elements, now);
  });
}

function writeCount(number: HTMLElement, count: number | null): void {
  const text = count == null ? '' : String(count);
  if (number.textContent === text) {
    return;
  }
  Object.assign(number, { textContent: text });
  if (count != null && !isMotionReduced()) {
    number.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], {
      duration: 320,
      easing: SMOOTH_EASING,
    });
  }
}

type OpeningFilm = {
  arrivalTimer: number;
  elapsed: number;
  footer: number | null;
  lastFrame: number;
  leaving: Animation | null;
  markTimer: number;
  onClose: (() => void) | null;
  pace: FramePace;
  request: number;
  scene: OpeningScene | null;
};
