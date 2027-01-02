import { beforeEach, expect, test, vi } from 'vitest';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import { viewState } from '#source/client/app/view-state';
import { selectPerson } from '#source/client/panel/person-panel';
import { focusFamily, renderFamily } from '#source/client/views/family-view';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { ControlElement } from '#tests/client/controls/fakes/control-element';
import {
  controlLike,
  controlOf,
  controlsLike,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';

const ENTRANCE_IN_MILLISECONDS = 1300;
const swipeEnds = { left: 100, right: 200 };

function openFamily(look: WholePageLook = {}): void {
  openWholePage({ search: '?view=family', ...look });
}

function swipe(fromX: number, toX: number, toY = 0): void {
  const pane = controlOf('reading-pane');
  pane.fire('touchstart', { touches: touchList({ clientX: fromX, clientY: 0 }) });
  pane.fire('touchend', { changedTouches: touchList({ clientX: toX, clientY: toY }) });
}

function touchList(...touches: ReadonlyArray<object>): object {
  return Object.assign([...touches], {
    item: (index: number): object | null => touches[index] ?? null,
  });
}

beforeEach(() => openFamily());

test('moves between the siblings with the arrows, the oldest first', () => {
  expect(viewState.focusedId).toBe('child');
  pressPageKey('ArrowRight');
  expect(viewState.focusedId).toBe('half');
  pressPageKey('ArrowRight');
  pressPageKey('Enter');
  expect(viewState.focusedId).toBe('half');
  pressPageKey('ArrowLeft');
  expect(viewState.focusedId).toBe('child');
});

test('leaves the arrows to a text field and to an open panel', () => {
  const field = new ControlElement('input');
  controlOf('page-header').append(field);
  field.fire('keydown', { key: 'ArrowRight' });
  expect(viewState.focusedId).toBe('child');
  selectPerson('child');
  pressPageKey('ArrowRight');
  expect(viewState.focusedId).toBe('child');
});

test('moves between the siblings with a swipe', () => {
  swipe(swipeEnds.right, swipeEnds.left);
  expect(viewState.focusedId).toBe('half');
  swipe(swipeEnds.left, swipeEnds.right);
  expect(viewState.focusedId).toBe('child');
});

test.each([
  { fromX: 200, name: 'a short swipe', toX: 170, toY: 0 },
  { fromX: 200, name: 'a swipe that scrolls the page', toX: 130, toY: 90 },
])('does not move with $name', ({ fromX, toX, toY }) => {
  swipe(fromX, toX, toY);
  expect(viewState.focusedId).toBe('child');
});

test('does not move with a swipe over the trail or with two fingers', () => {
  focusFamily('grandfather');
  const touch = { clientX: 200, clientY: 0 };
  controlLike({ inside: 'reading-pane', tag: 'nav' }).fire('touchstart', {
    touches: touchList(touch),
  });
  controlOf('reading-pane').fire('touchend', {
    changedTouches: touchList({ clientX: 0, clientY: 0 }),
  });
  controlOf('reading-pane').fire('touchstart', { touches: touchList(touch, touch) });
  controlOf('reading-pane').fire('touchend', { changedTouches: touchList() });
  expect(viewState.focusedId).toBe('grandfather');
});

test('closes the panel and shows the end of the trail of the new focus', () => {
  selectPerson('father');
  focusFamily('grandfather');
  expect(viewState.selectedId).toBeNull();
  const { scrollLeft, scrollWidth } = controlLike({ inside: 'reading-pane', tag: 'nav' });
  expect(scrollLeft).toBe(scrollWidth);
  focusFamily('stranger');
  expect(viewState.focusedId).toBe('grandfather');
});

test('goes back to the start person when it changes', () => {
  focusFamily('grandfather');
  viewState.rootId = 'mother';
  renderFamily();
  expect(controlLike({ inside: 'reading-pane', role: 'heading' }).textContent).toBe(
    'Clara do Bosque',
  );
});

test('moves who was already on the screen and reveals the others', () => {
  const pictures = { data: { monogram: anyValue }, inside: 'reading-pane' };
  for (const picture of controlsLike(pictures)) {
    Object.assign(picture.bounds, { width: 40 });
  }
  focusFamily('father');
  expect(
    controlLike({ inside: 'reading-pane', part: 'portrait' }).classList.contains('entering'),
  ).toBe(true);
  for (const picture of controlsLike(pictures)) {
    expect(picture.animate.mock.lastCall).toBeDefined();
  }
  vi.advanceTimersByTime(ENTRANCE_IN_MILLISECONDS);
  expect(
    controlLike({ inside: 'reading-pane', part: 'portrait' }).classList.contains('entering'),
  ).toBe(false);
});

test('changes the focus at once for who prefers less motion', () => {
  openFamily({ isMotionReduced: true });
  focusFamily('father');
  expect(
    controlLike({ inside: 'reading-pane', part: 'portrait' }).classList.contains('entering'),
  ).toBe(false);
});
