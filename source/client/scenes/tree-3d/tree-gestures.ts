import { showPerson } from '#source/client/context-menu/show-person';
import { registerTreeTouch } from '#source/client/context-menu/tree-touch';
import { clamp } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { wholeDistance } from '#source/client/scenes/tree-3d/camera';
import { drawTree, namesCanvas } from '#source/client/scenes/tree-3d/draw-tree';
import {
  currentTree,
  isTreeShown,
  treeScreen,
  treeViewer,
} from '#source/client/scenes/tree-3d/open-tree';
import { chooseInTree, hideHint } from '#source/client/scenes/tree-3d/tree-flight';

const HIGHEST_RISE = 1.25;
const LOWEST_RISE = -0.03;
const NEAREST_CAMERA = 1.5;
const PINCHED = 99;
const RISE_PER_PIXEL = 0.0045;
const RIGHT_BUTTON = 2;
const TAP_IN_PIXELS = 6;
const TURN_PER_PIXEL = 0.0062;
const keySpins: Readonly<Record<string, number>> = { ArrowLeft: -0.14, ArrowRight: 0.14 };
const keyRises: Readonly<Record<string, number>> = { ArrowDown: -0.08, ArrowUp: 0.08 };
const keyZooms: Readonly<Record<string, number>> = { '+': 0.88, '-': 1.14, '=': 0.88 };
const fingers = new Map<number, Finger>();
const gesture = { fingerDistance: 0, isHeld: false, lastTurnAt: 0, traveled: 0 };

function holdTree(): void {
  gesture.isHeld = true;
}

function personAtTreePoint(x: number, y: number): string | null {
  const bounds = namesCanvas()?.getBoundingClientRect();
  if (bounds == null) {
    return null;
  }
  const near = (currentTree()?.spots ?? [])
    .flatMap(({ depth, person, radius, strength, ...spot }) => {
      const distance = Math.hypot(spot.x - x + bounds.left, spot.y - y + bounds.top) - radius;
      return strength > 0.14 && distance < 14 ? [{ depth, distance, id: person.id }] : [];
    })
    .toSorted((one, other) => one.distance - other.distance || one.depth - other.depth);
  return near.at(0)?.id ?? null;
}

export function startTreeGestures(closeTree: () => void): void {
  const canvas = namesCanvas();
  registerTreeTouch({
    hold: holdTree,
    personAt: (target, x, y) => (target === namesCanvas() ? personAtTreePoint(x, y) : null),
  });
  canvas?.addEventListener('pointerdown', onPointerDown);
  canvas?.addEventListener('pointermove', onPointerMove);
  canvas?.addEventListener('pointerup', onPointerEnd);
  canvas?.addEventListener('pointercancel', onPointerEnd);
  canvas?.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      takeCamera();
      approach(Math.exp(event.deltaY * 0.0012));
      redrawStill();
    },
    { passive: false },
  );
  elementOf('tree-3d-close', HTMLElement).addEventListener('click', closeTree);
  elementOf('tree-3d-all', HTMLElement).addEventListener('click', () => {
    choose(null);
  });
  elementOf('tree-3d-person', HTMLElement).addEventListener('click', () => {
    const id = currentTree()?.chosen?.id;
    if (id != null) {
      closeTree();
      showPerson(id);
    }
  });
  document.addEventListener(
    'keydown',
    (event) => {
      onKeyDown(event, closeTree);
    },
    true,
  );
  new ResizeObserver(() => {
    if (currentTree()?.flight == null) {
      redrawStill();
    }
  }).observe(treeViewer());
}

function approach(factor: number): void {
  const opened = currentTree();
  if (opened != null) {
    const farthest = wholeDistance(opened.tree, treeScreen()) * 1.35;
    const distance = clamp(opened.camera.distance * factor, NEAREST_CAMERA, farthest);
    opened.camera = { ...opened.camera, distance };
  }
}

function choose(id: string | null): void {
  const opened = currentTree();
  if (opened != null) {
    opened.lastMovedAt = performance.now();
  }
  chooseInTree(id);
}

function distanceOfFingers(): number {
  const [first, second] = [...fingers.values()];
  return first == null || second == null ? 0 : Math.hypot(first.x - second.x, first.y - second.y);
}

function onKeyDown(event: KeyboardEvent, closeTree: () => void): void {
  const opened = currentTree();
  if (opened == null || !isTreeShown()) {
    return;
  }
  if (event.key !== 'Escape') {
    moveWithKey(event.key);
    return;
  }
  event.stopImmediatePropagation();
  if (opened.chosen == null) {
    closeTree();
  } else {
    chooseInTree(null);
  }
}

function moveWithKey(key: string): void {
  const spin = keySpins[key];
  const rise = keyRises[key];
  const zoom = keyZooms[key];
  if (spin == null && rise == null && zoom == null) {
    return;
  }
  takeCamera();
  turnCamera(spin ?? 0, rise ?? 0);
  approach(zoom ?? 1);
  redrawStill();
}

function onPointerDown(event: PointerEvent): void {
  const opened = currentTree();
  if (event.button === RIGHT_BUTTON || opened == null) {
    return;
  }
  gesture.isHeld = false;
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  switch (fingers.size) {
    case 1:
      gesture.traveled = 0;
      break;
    case 2:
      gesture.fingerDistance = distanceOfFingers();
      gesture.traveled = PINCHED;
      break;
  }
  opened.spinSpeed = 0;
  namesCanvas()?.setPointerCapture(event.pointerId);
}

function onPointerEnd(event: PointerEvent): void {
  const wasDown = fingers.delete(event.pointerId);
  const opened = currentTree();
  if (opened == null) {
    return;
  }
  const isTap =
    wasDown &&
    !gesture.isHeld &&
    event.type !== 'pointercancel' &&
    gesture.traveled < TAP_IN_PIXELS;
  if (!isTap) {
    if (performance.now() - gesture.lastTurnAt > 90) {
      opened.spinSpeed = 0;
    }
    return;
  }
  opened.lastMovedAt = performance.now();
  const id = personAtTreePoint(event.clientX, event.clientY);
  if (id !== (opened.chosen?.id ?? null)) {
    choose(id);
  }
}

function onPointerMove(event: PointerEvent): void {
  const before = fingers.get(event.pointerId);
  if (before == null || currentTree() == null || gesture.isHeld) {
    return;
  }
  const deltaX = event.clientX - before.x;
  const deltaY = event.clientY - before.y;
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  gesture.traveled += Math.hypot(deltaX, deltaY);
  if (gesture.traveled < TAP_IN_PIXELS) {
    return;
  }
  takeCamera();
  switch (fingers.size) {
    case 1:
      spinWithFinger(deltaX, deltaY);
      break;
    case 2:
      pinch();
      break;
  }
  redrawStill();
}

function pinch(): void {
  const distance = distanceOfFingers();
  approach(gesture.fingerDistance / Math.max(1, distance));
  gesture.fingerDistance = distance;
}

function redrawStill(): void {
  if (isMotionReduced()) {
    drawTree();
  }
}

function spinWithFinger(deltaX: number, deltaY: number): void {
  const opened = currentTree();
  if (opened == null) {
    return;
  }
  const now = performance.now();
  const elapsed = Math.max(8, now - gesture.lastTurnAt);
  const turn = -deltaX * TURN_PER_PIXEL;
  gesture.lastTurnAt = now;
  turnCamera(turn, deltaY * RISE_PER_PIXEL);
  opened.spinSpeed = clamp(opened.spinSpeed * 0.6 + (turn / elapsed) * 1000 * 0.4, -4, 4);
}

function takeCamera(): void {
  const opened = currentTree();
  if (opened != null) {
    opened.lastMovedAt = performance.now();
    opened.flight = null;
  }
  hideHint();
}

function turnCamera(turn: number, rise: number): void {
  const opened = currentTree();
  if (opened != null) {
    opened.camera = {
      ...opened.camera,
      rise: clamp(opened.camera.rise + rise, LOWEST_RISE, HIGHEST_RISE),
      turn: opened.camera.turn + turn,
    };
  }
}

type Finger = { x: number; y: number };
