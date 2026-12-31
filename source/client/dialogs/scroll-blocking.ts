import type { ScrollArea, ScrollDistance } from '#source/client/dialogs/scroll-edges';
import { closestElement } from '#source/client/controls/elements';
import {
  isPastEdge,
  isScrollable,
  scrollAxis,
  ScrollAxis,
} from '#source/client/dialogs/scroll-edges';
import { isScrollLocked } from '#source/client/dialogs/scroll-lock';

const SCROLL_ROOT_SELECTOR =
  '[data-element="filters-drawer"], [data-element="suggestion-modal"] .suggestion-box, [data-element="hypothesis-modal"] .suggestion-box, .list-box, [data-element="person-panel"], [data-element="timeline-scroll"], [data-element="document-text"], [data-scroll-area], .context-menu-list, .menu-list, .select-popup, .legend-popup';
const blockingOptions = { capture: true, passive: false };
let lastTouch: ScrollDistance | null = null;

export function startScrollBlocking(): void {
  document.addEventListener('touchstart', rememberTouch, { capture: true, passive: true });
  document.addEventListener('touchmove', blockTouch, blockingOptions);
  document.addEventListener(
    'wheel',
    (event) => {
      if (isScrollLocked()) {
        blockOutsideScroll(event, { horizontal: event.deltaX, vertical: event.deltaY });
      }
    },
    blockingOptions,
  );
}

function areaOf(element: Element, axis: ScrollAxis): ScrollArea {
  switch (axis) {
    case ScrollAxis.HORIZONTAL:
      return {
        contentSize: element.scrollWidth,
        position: element.scrollLeft,
        visibleSize: element.clientWidth,
      };
    case ScrollAxis.VERTICAL:
      return {
        contentSize: element.scrollHeight,
        position: element.scrollTop,
        visibleSize: element.clientHeight,
      };
  }
}

function blockOutsideScroll(event: Event, distance: ScrollDistance): void {
  const axis = scrollAxis(distance);
  if (event.cancelable && !hasRoomToScroll(event, axis, lengthOn(axis, distance))) {
    event.preventDefault();
  }
}

function blockTouch(event: TouchEvent): void {
  if (!isScrollLocked()) {
    return;
  }
  const touch = event.touches.item(0);
  if (event.touches.length > 1 || touch == null) {
    event.preventDefault();
    return;
  }
  const start = lastTouch ?? pointOf(touch);
  blockOutsideScroll(event, {
    horizontal: start.horizontal - touch.clientX,
    vertical: start.vertical - touch.clientY,
  });
  lastTouch = pointOf(touch);
}

function hasRoomToScroll(event: Event, axis: ScrollAxis, length: number): boolean {
  const root = closestElement(event, SCROLL_ROOT_SELECTOR);
  if (root == null) {
    return false;
  }
  let element = event.target instanceof Element ? event.target : null;
  while (element != null) {
    const area = areaOf(element, axis);
    if (isScrollable(overflowOf(element, axis), area) && !isPastEdge(length, area)) {
      return true;
    }
    element = element === root ? null : element.parentElement;
  }
  return false;
}

function lengthOn(axis: ScrollAxis, distance: ScrollDistance): number {
  switch (axis) {
    case ScrollAxis.HORIZONTAL:
      return distance.horizontal;
    case ScrollAxis.VERTICAL:
      return distance.vertical;
  }
}

function overflowOf(element: Element, axis: ScrollAxis): string {
  const style = getComputedStyle(element);
  switch (axis) {
    case ScrollAxis.HORIZONTAL:
      return style.overflowX;
    case ScrollAxis.VERTICAL:
      return style.overflowY;
  }
}

function pointOf({ clientX, clientY }: Touch): ScrollDistance {
  return { horizontal: clientX, vertical: clientY };
}

function rememberTouch(event: TouchEvent): void {
  const touch = event.touches.item(0);
  lastTouch = isScrollLocked() && touch != null ? pointOf(touch) : null;
}
