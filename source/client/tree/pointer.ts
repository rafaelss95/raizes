import type { Point } from '#source/client/motion/curves';
import type { ViewTransform } from '#source/client/tree/layout-store';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { contribute } from '#source/client/forms/contribution';
import { viewportElement } from '#source/client/page/areas';
import { elementOf, isPhone } from '#source/client/page/dom';
import { kinshipSheet } from '#source/client/people/people-sheets';
import { toggleBud } from '#source/client/tree/canopy';
import { isPersonHovered, setHoveredPerson } from '#source/client/tree/highlight';
import { viewTransform } from '#source/client/tree/layout-store';
import { showMinimap } from '#source/client/tree/minimap';
import { touchedLink } from '#source/client/tree/touched-link';
import { boundedScale, showView, zoomAt, zoomCenter } from '#source/client/tree/viewport';

const DRAG_DISTANCE_IN_PIXELS = 5;
const GHOST_TAP_DISTANCE_IN_PIXELS = 12;
const GHOST_TAP_MILLISECONDS = 800;
const OVERLAY_SELECTOR =
  '.zoom-controls, .minimap, .legend-popup, [data-element="fan-families"], [data-element="legend-button"]';
const PERSON_SELECTOR = '.sector[data-id], .card';
const SUGGESTION_DELAY_IN_MILLISECONDS = 80;
const UNION_SELECTOR = '.union-sign';
const activePointers = new Map<number, Point>();
const gesture: Gesture = { drag: null, ghostTap: null, hasMoved: false, pinch: null };
const openedByTap = ['person-panel', kinshipSheet.element];
const pressKeys = new Set([' ', 'Enter']);

export function cancelDrag(): void {
  gesture.hasMoved = true;
  gesture.drag = null;
}

export function hasMapMoved(): boolean {
  return gesture.hasMoved;
}

export function startPointer({ isScrollLocked }: PointerOptions): void {
  const viewport = viewportElement();
  viewport.addEventListener('pointerdown', (event) => {
    if (event.button === 2) {
      return;
    } else if (isScrollLocked()) {
      stopEvent(event);
      return;
    }
    startGesture(event);
  });
  viewport.addEventListener('pointermove', continueGesture);
  viewport.addEventListener('pointerup', endGesture);
  viewport.addEventListener('pointercancel', endGesture);
  viewport.addEventListener(
    'wheel',
    (event) => {
      stopEvent(event);
      if (!isScrollLocked()) {
        zoomByWheel(event);
      }
    },
    { passive: false },
  );
  viewport.addEventListener('keydown', pressFocused);
  viewport.addEventListener('mouseover', (event) => {
    hoverPerson(closestElement(event.target, '.card')?.dataset.id ?? null);
  });
  viewport.addEventListener('mouseleave', () => {
    if (!isPersonHovered(null)) {
      setHoveredPerson(null);
      pageAction('updateHighlight')();
    }
  });
  document.addEventListener('click', ignoreGhostTap, true);
  elementOf('zoom-in', HTMLElement).addEventListener('click', () => {
    zoomCenter(1.25);
    showMinimap();
  });
  elementOf('zoom-out', HTMLElement).addEventListener('click', () => {
    zoomCenter(0.8);
    showMinimap();
  });
}

function closestElement(
  target: EventTarget | null,
  selector: string,
): HTMLElement | SVGElement | null {
  return target instanceof Element ? target.closest<HTMLElement | SVGElement>(selector) : null;
}

function continueGesture({ clientX, clientY, pointerId }: PointerEvent): void {
  if (!activePointers.has(pointerId)) {
    return;
  }
  activePointers.set(pointerId, { x: clientX, y: clientY });
  const [first, second] = activePointers.values();
  if (gesture.pinch != null && first != null && second != null) {
    pinchView(gesture.pinch, first, second);
  } else if (gesture.drag != null) {
    dragView(gesture.drag, { x: clientX, y: clientY });
  }
}

function dragView({ pointer, view }: Drag, { x, y }: Point): void {
  const deltaX = x - pointer.x;
  const deltaY = y - pointer.y;
  if (!gesture.hasMoved && Math.abs(deltaX) + Math.abs(deltaY) > DRAG_DISTANCE_IN_PIXELS) {
    gesture.hasMoved = true;
    viewportElement().classList.add('dragging');
  }
  if (gesture.hasMoved) {
    showView({ scale: viewTransform.scale, x: view.x + deltaX, y: view.y + deltaY }, false);
    showMinimap();
  }
}

function endGesture(event: PointerEvent): void {
  const isTap = activePointers.size === 1 && !gesture.hasMoved && event.type === 'pointerup';
  if (!activePointers.delete(event.pointerId)) {
    return;
  }
  const [first, second] = activePointers.values();
  gesture.pinch = null;
  if (first == null) {
    gesture.drag = null;
    viewportElement().classList.remove('dragging');
  } else if (second == null) {
    gesture.drag = { pointer: first, view: { ...viewTransform } };
  } else {
    startPinch(first, second);
  }
  if (isTap) {
    tapAt({ x: event.clientX, y: event.clientY });
  }
}

function hoverPerson(id: string | null): void {
  const isDragging = gesture.hasMoved && activePointers.size > 0;
  if (!isDragging && !isPersonHovered(id)) {
    setHoveredPerson(id);
    pageAction('updateHighlight')();
  }
}

function ignoreGhostTap(event: MouseEvent): void {
  const { ghostTap } = gesture;
  gesture.ghostTap = null;
  if (ghostTap == null || !(event.target instanceof Node)) {
    return;
  }
  const { moment, x, y } = ghostTap;
  const distance = Math.abs(event.clientX - x) + Math.abs(event.clientY - y);
  const isRecent = Date.now() - moment < GHOST_TAP_MILLISECONDS;
  const { target } = event;
  const isOpened = openedByTap.some((name) => elementOf(name, HTMLElement).contains(target));
  if (isRecent && isOpened && distance < GHOST_TAP_DISTANCE_IN_PIXELS) {
    event.preventDefault();
    event.stopPropagation();
  }
}

function middleOf(first: Point, second: Point): Point {
  const { left, top } = viewportElement().getBoundingClientRect();
  return { x: (first.x + second.x) / 2 - left, y: (first.y + second.y) / 2 - top };
}

function pinchView({ center, distance, view }: Pinch, first: Point, second: Point): void {
  if (distance <= 0) {
    return;
  }
  const scale = boundedScale(
    (view.scale * Math.hypot(first.x - second.x, first.y - second.y)) / distance,
  );
  const { x, y } = middleOf(first, second);
  showView(
    {
      scale,
      x: x - ((center.x - view.x) / view.scale) * scale,
      y: y - ((center.y - view.y) / view.scale) * scale,
    },
    false,
  );
  showMinimap();
}

function pressFocused(event: KeyboardEvent): void {
  if (!pressKeys.has(event.key)) {
    return;
  }
  const bud = closestElement(event.target, '.bud')?.dataset.bud;
  const vacancy = closestElement(event.target, '.vacancy')?.dataset.suggest;
  const person = closestElement(event.target, PERSON_SELECTOR)?.dataset.id;
  const union = closestElement(event.target, UNION_SELECTOR)?.dataset.link;
  if (union != null) {
    event.preventDefault();
    pageAction('openKinshipPair')(union);
  } else if (bud != null) {
    event.preventDefault();
    toggleBud(bud, true);
  } else if (vacancy != null) {
    event.preventDefault();
    contribute(vacancy);
  } else if (person != null) {
    event.preventDefault();
    pageAction('selectPerson')(person);
  }
}

function startGesture({ clientX, clientY, pointerId, target }: PointerEvent): void {
  if (closestElement(target, OVERLAY_SELECTOR) != null) {
    return;
  }
  hasCapturedPointer(pointerId);
  activePointers.set(pointerId, { x: clientX, y: clientY });
  const [first, second] = activePointers.values();
  if (first != null && second == null) {
    gesture.drag = { pointer: first, view: { ...viewTransform } };
    gesture.hasMoved = false;
  } else if (first != null && second != null && activePointers.size === 2) {
    startPinch(first, second);
  }
}

function startPinch(first: Point, second: Point): void {
  const distance = Math.hypot(first.x - second.x, first.y - second.y);
  gesture.pinch = { center: middleOf(first, second), distance, view: { ...viewTransform } };
  cancelDrag();
}

function hasCapturedPointer(pointerId: number): boolean {
  try {
    viewportElement().setPointerCapture(pointerId);
    return true;
  } catch {
    return false;
  }
}

function stopEvent(event: Event): void {
  if (event.cancelable) {
    event.preventDefault();
  }
}

function tapAt({ x, y }: Point): void {
  const element = document.elementFromPoint(x, y);
  const distance = closestElement(element, '[data-progress]')?.dataset.progress;
  const strength = closestElement(element, '[data-evidence]')?.dataset.evidence;
  if (distance != null) {
    pageAction('openProgress')(distance);
  } else if (strength == null) {
    tapOnTree(element, { x, y });
  } else {
    pageAction('openEvidence')(strength);
  }
}

function tapOnTree(element: Element | null, { x, y }: Point): void {
  const bud = closestElement(element, '.bud')?.dataset.bud;
  const suggestion = closestElement(element, '[data-suggest]')?.dataset.suggest;
  const person = closestElement(element, PERSON_SELECTOR)?.dataset.id;
  if (bud != null) {
    toggleBud(bud);
  } else if (suggestion != null) {
    setTimeout(() => {
      contribute(suggestion);
    }, SUGGESTION_DELAY_IN_MILLISECONDS);
  } else if (person == null) {
    tapOnLink({ x, y });
  } else {
    gesture.ghostTap = { moment: Date.now(), x, y };
    pageAction('selectPerson')(person);
  }
}

function tapOnLink(point: Point): void {
  const link = touchedLink(point);
  if (link != null) {
    gesture.ghostTap = { moment: Date.now(), ...point };
    pageAction('openKinshipPair')(link);
  } else if (viewState.selectedId != null && isPhone()) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
    pageAction('updateHighlight')();
  }
}

function zoomByWheel({ clientX, clientY, ctrlKey, deltaY }: WheelEvent): void {
  if (deltaY === 0) {
    return;
  }
  const { left, top } = viewportElement().getBoundingClientRect();
  const step = ctrlKey ? 0.06 : 0.1;
  zoomAt(deltaY < 0 ? 1 + step : 1 - step, clientX - left, clientY - top);
}

type Drag = { pointer: Point; view: ViewTransform };

type Gesture = {
  drag: Drag | null;
  ghostTap: GhostTap | null;
  hasMoved: boolean;
  pinch: Pinch | null;
};

type GhostTap = { moment: number; x: number; y: number };

type Pinch = { center: Point; distance: number; view: ViewTransform };

export type PointerOptions = { isScrollLocked: () => boolean };
