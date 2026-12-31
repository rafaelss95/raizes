import type { Point } from '#source/client/motion/curves';
import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { isKnownPerson } from '#source/client/family/family-store';
import { readingPane } from '#source/client/page/areas';
import { isMotionReduced } from '#source/client/page/dom';
import { captureFaces } from '#source/client/views/faces';
import { portraitHtml } from '#source/client/views/family-portrait';
import { applyReadingLayout } from '#source/client/views/reading-layout';
import { isFamilyView } from '#source/client/views/shown-view';
import { siblingGroup } from '#source/client/views/siblings';
import { animateFamily } from '#source/client/views/view-motion';

const FIELD_SELECTOR = 'input, textarea, select, [role=dialog]';
const SWIPE_PIXELS = 56;
const SWIPE_SLOPE = 1.6;
const arrowSteps = new Map([
  ['ArrowLeft', -1],
  ['ArrowRight', 1],
]);
const focus: Focus = { rootId: null };
const swipe: Swipe = { start: null };

export function focusFamily(id: string): void {
  if (!isKnownPerson(id)) {
    return;
  }
  const hasChanged = viewState.focusedId !== id;
  const before = captureFaces();
  setFamilyFocus(id);
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
  renderFamily();
  readingPane().scrollTop = 0;
  if (hasChanged && !isMotionReduced()) {
    animateFamily(before);
  }
  updateAddress();
}

export function renderFamily(): void {
  applyReadingLayout();
  const pane = readingPane();
  pane.innerHTML = portraitHtml(focusedPerson());
  const trail = pane.querySelector('.trail');
  if (trail != null) {
    trail.scrollLeft = trail.scrollWidth;
  }
}

export function setFamilyFocus(id: string): void {
  viewState.focusedId = id;
  focus.rootId = viewState.rootId;
}

export function startFamilyView(): void {
  const pane = readingPane();
  pane.addEventListener('touchstart', startSwipe, { passive: true });
  pane.addEventListener('touchend', endSwipe, { passive: true });
  document.addEventListener('keydown', followArrowKey);
}

function endSwipe({ changedTouches }: TouchEvent): void {
  const { start } = swipe;
  const [touch] = changedTouches;
  swipe.start = null;
  if (start == null || touch == null) {
    return;
  }
  const deltaX = touch.clientX - start.x;
  const deltaY = touch.clientY - start.y;
  if (Math.abs(deltaX) > SWIPE_PIXELS && Math.abs(deltaX) > Math.abs(deltaY) * SWIPE_SLOPE) {
    focusSibling(deltaX < 0 ? 1 : -1);
  }
}

function focusedPerson(): string {
  const { focusedId, rootId } = viewState;
  if (focus.rootId === rootId && isKnownPerson(focusedId)) {
    return focusedId;
  }
  setFamilyFocus(rootId);
  return rootId;
}

function focusSibling(step: number): void {
  const siblings = siblingGroup(focusedPerson());
  const sibling = siblings[siblings.indexOf(focusedPerson()) + step];
  if (sibling != null) {
    focusFamily(sibling);
  }
}

function followArrowKey({ key, target }: KeyboardEvent): void {
  const step = arrowSteps.get(key);
  const isWriting = target instanceof Element && target.closest(FIELD_SELECTOR) != null;
  const canMove = isFamilyView() && viewState.selectedId == null && !isWriting;
  if (step != null && canMove) {
    focusSibling(step);
  }
}

function startSwipe({ target, touches }: TouchEvent): void {
  const [touch] = touches;
  const isOnTrail = target instanceof Element && target.closest('.trail') != null;
  swipe.start =
    isFamilyView() && touches.length === 1 && touch != null && !isOnTrail
      ? { x: touch.clientX, y: touch.clientY }
      : null;
}

type Focus = { rootId: string | null };

type Swipe = { start: Point | null };
