import type { ViewTransform } from '#source/client/tree/layout-store';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';

const MOVE_IN_MILLISECONDS = 340;
const PAUSE_IN_MILLISECONDS = 160;
const SHRINK_AHEAD = 0.625;
const stretchLimits = { largest: 3, smallest: 0.8 };
const state: CameraState = {
  drawnScale: 1,
  isMoving: false,
  moveCount: 0,
  settleTimer: null,
  view: { scale: 1, x: 0, y: 0 },
};

export function moveCamera(view: ViewTransform, shouldAnimate: boolean): void {
  const wasMoving = state.isMoving;
  stopSettling();
  if (shouldAnimate && !isMotionReduced()) {
    if (!wasMoving && view.scale / state.drawnScale < stretchLimits.smallest) {
      state.drawnScale = view.scale;
      writeCamera(state.view, true);
      cameraElement().getBoundingClientRect();
    }
    state.isMoving = true;
    settleAfter(MOVE_IN_MILLISECONDS);
  } else {
    const stretch = view.scale / state.drawnScale;
    if (stretch > stretchLimits.largest) {
      state.drawnScale = view.scale;
    } else if (stretch < stretchLimits.smallest) {
      state.drawnScale = view.scale * SHRINK_AHEAD;
    }
    if (state.drawnScale !== view.scale) {
      settleAfter(PAUSE_IN_MILLISECONDS);
    }
  }
  state.view = { ...view };
  writeCamera(state.view, !shouldAnimate);
}

export function settleCamera(): void {
  stopSettling();
  state.drawnScale = state.view.scale;
  writeCamera(state.view, true);
}

function cameraElement(): HTMLElement {
  return elementOf('camera', HTMLElement);
}

function settleAfter(milliseconds: number): void {
  const { moveCount } = state;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (state.moveCount === moveCount) {
        state.settleTimer = setTimeout(settleCamera, milliseconds);
      }
    });
  });
}

function stopSettling(): void {
  if (state.settleTimer != null) {
    clearTimeout(state.settleTimer);
  }
  state.isMoving = false;
  state.moveCount += 1;
  state.settleTimer = null;
}

function writeCamera({ scale, x, y }: ViewTransform, isStill: boolean): void {
  const { classList, style } = cameraElement();
  const { drawnScale } = state;
  classList.toggle('still', isStill);
  style.transform = `translate(${x}px,${y}px) scale(${scale / drawnScale})`;
  elementOf('world', HTMLElement).style.transform = `scale(${drawnScale / textScale()})`;
}

type CameraState = {
  drawnScale: number;
  isMoving: boolean;
  moveCount: number;
  settleTimer: ReturnType<typeof setTimeout> | null;
  view: ViewTransform;
};
