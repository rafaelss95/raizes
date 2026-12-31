import type { Place } from '#source/client/context-menu/menu-position';
import type { FoundPerson } from '#source/client/context-menu/person-at-point';
import { pageAction } from '#source/client/app/page-actions';
import { isHidden } from '#source/client/context-menu/hidden';
import { personAtPoint } from '#source/client/context-menu/person-at-point';
import { holdTree } from '#source/client/context-menu/tree-touch';
import { elementOf, isMotionReduced } from '#source/client/page/dom';

const HALF = 0.5;
const HOLD_IN_MILLISECONDS = 460;
const RELEASE_SPEED = 2;
const VIBRATION_IN_MILLISECONDS = 12;
const WALK_IN_PIXELS = 9;
const state: PressState = { press: null, shouldIgnoreClick: false };

export function startLongPress(): void {
  document.addEventListener(
    'pointerdown',
    (event) => {
      release();
      state.shouldIgnoreClick = false;
      if (event.pointerType !== 'mouse' && event.isPrimary && !isMenuOpen()) {
        startPress(event);
      }
    },
    true,
  );
  document.addEventListener('pointermove', releaseWhenMoved, true);
  document.addEventListener('pointercancel', release, true);
  document.addEventListener('pointerup', release, true);
  document.addEventListener('scroll', release, true);
  document.addEventListener('click', ignoreHeldClick, true);
  document.addEventListener('contextmenu', onContextMenu);
  addEventListener('blur', release);
}

function hold(): void {
  if (state.press == null) {
    return;
  }
  const { id, x, y } = state.press;
  release();
  pageAction('cancelDrag')();
  holdTree();
  state.shouldIgnoreClick = true;
  if ('vibrate' in navigator) {
    navigator.vibrate(VIBRATION_IN_MILLISECONDS);
  }
  pageAction('openContextMenu')(id, { x, y });
}

function ignoreHeldClick(event: Event): void {
  if (state.shouldIgnoreClick) {
    state.shouldIgnoreClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

function onContextMenu(event: MouseEvent): void {
  if (state.shouldIgnoreClick) {
    event.preventDefault();
    return;
  }
  const { clientX, clientY } = event;
  const isByKey = (clientX === 0 && clientY === 0) || event.button === -1;
  const wasOpen = isMenuOpen();
  menuElement().hidden = true;
  const target = isByKey ? document.activeElement : document.elementFromPoint(clientX, clientY);
  const person = personAtPoint(target, clientX, clientY);
  if (wasOpen || person != null) {
    event.preventDefault();
  }
  if (person != null) {
    release();
    pageAction('openContextMenu')(
      person.id,
      isByKey ? middleOf(target) : { x: clientX, y: clientY },
    );
  }
}

function isMenuOpen(): boolean {
  return !isHidden(menuElement());
}

function menuElement(): HTMLElement {
  return elementOf('context-menu', HTMLElement);
}

function middleOf(target: Element | null): Place {
  const { height, left, top, width } = target?.getBoundingClientRect() ?? new DOMRect();
  return { x: left + width * HALF, y: top + height * HALF };
}

function pressAnimation({ element }: FoundPerson): Animation | null {
  if (element == null || isMotionReduced()) {
    return null;
  }
  const frames =
    element instanceof SVGElement
      ? [{ opacity: 1 }, { opacity: 0.72 }]
      : [{ scale: 1 }, { scale: 0.95 }];
  return element.animate(frames, {
    delay: 120,
    duration: 340,
    easing: 'ease-out',
    fill: 'forwards',
  });
}

function release(): void {
  if (state.press == null) {
    return;
  }
  const { animation, timer } = state.press;
  clearTimeout(timer);
  state.press = null;
  if (animation != null) {
    animation.playbackRate = RELEASE_SPEED;
    animation.reverse();
    animation.addEventListener('finish', () => {
      animation.cancel();
    });
  }
}

function releaseWhenMoved({ clientX, clientY }: PointerEvent): void {
  const { press } = state;
  if (press != null && Math.hypot(clientX - press.x, clientY - press.y) > WALK_IN_PIXELS) {
    release();
  }
}

function startPress(event: PointerEvent): void {
  const { clientX, clientY, target } = event;
  const person = personAtPoint(target, clientX, clientY);
  if (person != null) {
    state.press = {
      animation: pressAnimation(person),
      id: person.id,
      timer: setTimeout(hold, HOLD_IN_MILLISECONDS),
      x: clientX,
      y: clientY,
    };
  }
}

type Hold = { animation: Animation | null; id: string; timer: ReturnType<typeof setTimeout> };

type Press = Hold & Place;

type PressState = { press: Press | null; shouldIgnoreClick: boolean };
