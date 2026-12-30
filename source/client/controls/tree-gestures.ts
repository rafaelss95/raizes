import { pageAction } from '#source/client/app/page-actions';
import { didDrawerJustMove } from '#source/client/controls/drawer-space';
import { closestElement } from '#source/client/controls/elements';
import { isScrollLocked } from '#source/client/dialogs/scroll-lock';
import { elementOf } from '#source/client/page/dom';

const CLOSE_VIEW_SCALE = 1.3;
const CONTROL_SELECTOR =
  '.card, .zoom-controls, .limb-buttons, .minimap, .legend, .legend-filter, [data-element="legend-button"], .panel';
const DOUBLE_TAP_DISTANCE_IN_PIXELS = 30;
const DOUBLE_TAP_TIME_IN_MILLISECONDS = 320;
const ROTATION_DELAY_IN_MILLISECONDS = 250;
const ZOOM_FACTOR = 1.6;
let lastTap: Tap | null = null;

export function isDoubleTap({ distance, elapsedTime }: TapPair): boolean {
  return elapsedTime < DOUBLE_TAP_TIME_IN_MILLISECONDS && distance < DOUBLE_TAP_DISTANCE_IN_PIXELS;
}

export function startTreeGestures(): void {
  const viewport = elementOf('viewport', HTMLElement);
  elementOf('focus-root-button', HTMLElement).addEventListener('click', () => {
    pageAction('focusRoot')();
  });
  viewport.addEventListener('dblclick', (event) => {
    if (closestElement(event, CONTROL_SELECTOR) == null && !isScrollLocked()) {
      event.preventDefault();
      zoomAtPoint(event);
    }
  });
  viewport.addEventListener('pointerup', (event) => {
    if (event.pointerType === 'touch') {
      readTap(event);
    }
  });
}

export function startViewResize(): void {
  new ResizeObserver(() => {
    if (!didDrawerJustMove()) {
      pageAction('frameView')();
    }
  }).observe(elementOf('viewport', HTMLElement));
  addEventListener('orientationchange', () => {
    setTimeout(() => {
      pageAction('frameView')();
    }, ROTATION_DELAY_IN_MILLISECONDS);
  });
}

function readTap(event: PointerEvent): void {
  if (pageAction('hasMapMoved')() || closestElement(event, CONTROL_SELECTOR) != null) {
    lastTap = null;
    return;
  }
  const tap = { time: Date.now(), x: event.clientX, y: event.clientY };
  if (lastTap != null && isDoubleTap(tapPair(lastTap, tap))) {
    lastTap = null;
    zoomAtPoint(event);
  } else {
    lastTap = tap;
  }
}

function tapPair(first: Tap, second: Tap): TapPair {
  return {
    distance: Math.hypot(second.x - first.x, second.y - first.y),
    elapsedTime: second.time - first.time,
  };
}

function zoomAtPoint(event: MouseEvent): void {
  if (pageAction('viewScale')() >= CLOSE_VIEW_SCALE) {
    pageAction('frameView')();
    return;
  }
  const { left, top } = elementOf('viewport', HTMLElement).getBoundingClientRect();
  pageAction('zoomAt')(ZOOM_FACTOR, event.clientX - left, event.clientY - top);
}

type Tap = { time: number; x: number; y: number };

type TapPair = { distance: number; elapsedTime: number };
