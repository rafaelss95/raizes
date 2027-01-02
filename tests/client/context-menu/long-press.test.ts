import { beforeEach, expect, test, vi } from 'vitest';
import type { Point } from '#source/client/motion/curves';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import type { FakeAnimation } from '#tests/client/scenes/fakes/fake-animation';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { registerPageActions } from '#source/client/app/page-actions';
import {
  closeMenu,
  hideMenu,
  isMenuOpen,
  menuStore,
  showMenu,
} from '#source/client/context-menu/menu-store';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  fireOnWindow,
  pointAt,
} from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';

const CARD_LEFT_IN_PIXELS = 40;
const IGNORED_COUNT = 2;
const HOLD_IN_MILLISECONDS = 460;
const finger = { clientX: 50, clientY: 60 };

function cardOf(id: string): FakeElement {
  return controlLike({ data: { id }, inside: 'world' });
}

function lastAnimation({ animate }: FakeElement): FakeAnimation {
  const result = animate.mock.results.at(-1);
  if (result?.type !== 'return') {
    throw new TypeError('The element has no animation.');
  }
  return result.value;
}

function press(element: FakeElement, pointerType = 'touch'): void {
  element.fire('pointerdown', { ...finger, button: 0, isPrimary: true, pointerId: 1, pointerType });
}

function openPage(look: WholePageLook = {}): void {
  openWholePage(look);
  hideMenu();
  registerPageActions({
    closeContextMenu: closeMenu,
    openContextMenu: (personId, point) => showMenu({ actions: [], personId, point }),
  });
}

beforeEach(() => {
  openPage();
  press(controlOf('zoom-in'), 'mouse');
});

test('opens the menu after a long touch and ignores the click that ends it', () => {
  const vibrate = vi.fn<() => void>();
  const preventDefault = vi.fn<() => void>();
  vi.stubGlobal('navigator', { vibrate });
  const card = cardOf('father');
  press(card);
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(isMenuOpen()).toBe(true);
  expect(vibrate).toHaveBeenCalledOnce();
  card.fire('contextmenu', { clientX: 50, clientY: 60, preventDefault });
  controlOf('zoom-in').fire('click', { preventDefault });
  expect(preventDefault).toHaveBeenCalledTimes(IGNORED_COUNT);
  controlOf('zoom-in').fire('click', { preventDefault });
  expect(preventDefault).toHaveBeenCalledTimes(IGNORED_COUNT);
});

test('waits for a menu that has not loaded', () => {
  const openContextMenu = vi.fn<(id: string, point: Point) => void>();
  registerPageActions({ openContextMenu });
  press(cardOf('father'));
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(openContextMenu).toHaveBeenCalledExactlyOnceWith(
    'father',
    placeAt(finger.clientX, finger.clientY),
  );
});

test('does not wait for the mouse or for a touch outside a person', () => {
  press(cardOf('father'), 'mouse');
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  press(controlOf('zoom-in'));
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(isMenuOpen()).toBe(false);
});

test('gives up when the finger moves away, but not when it trembles', () => {
  press(cardOf('father'));
  cardOf('father').fire('pointermove', { clientX: 53, clientY: 62, pointerId: 1 });
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(isMenuOpen()).toBe(true);
  hideMenu();
  press(cardOf('father'));
  cardOf('father').fire('pointermove', { clientX: 80, clientY: 60, pointerId: 1 });
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(isMenuOpen()).toBe(false);
});

test.each(['pointerup', 'pointercancel', 'scroll'])('gives up with a %s', (type) => {
  press(cardOf('father'));
  cardOf('father').fire(type, { clientX: 50, clientY: 60, pointerId: 1 });
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(isMenuOpen()).toBe(false);
});

test('undoes the press animation when the touch ends', () => {
  const card = cardOf('father');
  card.animate.mockClear();
  press(card);
  const { cancel, reverse } = lastAnimation(card);
  fireOnWindow('blur');
  expect(reverse).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(cancel).toHaveBeenCalledOnce();
});

test('holds a sector of the fan, and a card without motion', () => {
  openPage({ search: '?view=fan' });
  press(cardOf('father'));
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(isMenuOpen()).toBe(true);
  openPage({ isMotionReduced: true });
  press(cardOf('father'));
  vi.advanceTimersByTime(HOLD_IN_MILLISECONDS);
  expect(isMenuOpen()).toBe(true);
  expect(cardOf('father').animate).not.toHaveBeenCalled();
});

test('opens with the menu key on the card in focus', () => {
  cardOf('mother').focus();
  cardOf('mother').bounds = { ...cardOf('mother').bounds, left: CARD_LEFT_IN_PIXELS, top: 80 };
  controlOf('viewport').fire('contextmenu', { button: 0, clientX: 0, clientY: 0 });
  expect(menuStore.current()).toMatchObject({ isOpen: true, personId: 'mother' });
  expect(menuStore.current().point.x).toBeGreaterThanOrEqual(CARD_LEFT_IN_PIXELS);
});

test('leaves the menu of the browser alone outside a person', () => {
  const preventDefault = vi.fn<() => void>();
  pointAt(controlOf('zoom-in'));
  controlOf('zoom-in').fire('contextmenu', { clientX: 5, clientY: 5, preventDefault });
  expect(preventDefault).not.toHaveBeenCalled();
  pointAt(cardOf('father'));
  cardOf('father').fire('contextmenu', { clientX: 5, clientY: 5 });
  pointAt(null);
  controlOf('zoom-in').fire('contextmenu', { clientX: 5, clientY: 5, preventDefault });
  expect(preventDefault).toHaveBeenCalledOnce();
  expect(isMenuOpen()).toBe(false);
});
