import { beforeEach, expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { viewTransform } from '#source/client/tree/layout-store';
import { hasMapMoved } from '#source/client/tree/pointer';
import { coverPage } from '#source/client/windows/scroll-lock';
import { watchSuggestionOpening } from '#tests/client/app/fakes/suggestion-opening';
import {
  markedPersonIds,
  openWholePage,
  personIdsIn,
  tap,
} from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, pointAt } from '#tests/client/controls/fakes/controls-page';
import { FakeElement as PageElement } from '#tests/client/scenes/fakes/fake-element';
import { placeAt } from '#tests/client/scenes/fakes/place';

function finger(type: string, pointerId: number, left: number, top: number): void {
  const event = { button: 0, buttons: 1, clientX: left, clientY: top, pointerId, type };
  controlOf('viewport').fire(type, event);
}

function cardOf(id: string): FakeElement {
  return controlLike({ data: { id }, inside: 'world', part: 'card' });
}

function isDimmed(id: string): boolean {
  return cardOf(id).classList.contains('dimmed');
}

beforeEach(() => {
  openWholePage();
  tap(controlOf('world'));
  Object.assign(viewTransform, { scale: 1, ...placeAt(100, 50) });
});

test('drags the tree with one finger', () => {
  pointAt(null);
  finger('pointerdown', 1, 200, 200);
  finger('pointermove', 1, 202, 201);
  expect(hasMapMoved()).toBe(false);
  finger('pointermove', 1, 240, 170);
  expect(viewTransform).toStrictEqual({ scale: 1, ...placeAt(140, 20) });
  expect(controlOf('viewport').classList.contains('dragging')).toBe(true);
  finger('pointerup', 1, 240, 170);
  expect(controlOf('viewport').classList.contains('dragging')).toBe(false);
  finger('pointermove', 1, 400, 400);
  expect(viewTransform.x).toBe(140);
  expect(viewState.selectedId).toBeNull();
});

test('zooms around the middle of two fingers and goes on with the one that stays', () => {
  finger('pointerdown', 1, 100, 100);
  finger('pointerdown', 2, 200, 100);
  finger('pointermove', 2, 300, 100);
  expect(viewTransform).toStrictEqual({ scale: 2, ...placeAt(100, 0) });
  finger('pointerup', 2, 300, 100);
  finger('pointermove', 1, 110, 120);
  expect(viewTransform).toStrictEqual({ scale: 2, ...placeAt(110, 20) });
  finger('pointercancel', 1, 110, 120);
  expect(viewState.selectedId).toBeNull();
});

test('keeps the size while two fingers are on the same point', () => {
  finger('pointerdown', 1, 100, 100);
  finger('pointerdown', 2, 100, 100);
  finger('pointermove', 2, 300, 100);
  expect(viewTransform.scale).toBe(1);
  finger('pointerup', 1, 100, 100);
  finger('pointerup', 2, 100, 100);
});

test('ignores the right button and the buttons over the tree', () => {
  controlOf('viewport').fire('pointerdown', { button: 2, clientX: 0, clientY: 0, pointerId: 1 });
  finger('pointermove', 1, 90, 90);
  controlOf('zoom-in').fire('pointerdown', { button: 0, clientX: 0, clientY: 0, pointerId: 1 });
  finger('pointermove', 1, 90, 90);
  expect(viewTransform.x).toBe(100);
});

test('zooms with the wheel around the pointer', () => {
  controlOf('viewport').fire('wheel', { clientX: 100, clientY: 50, deltaY: -1 });
  expect(viewTransform).toStrictEqual({ scale: 1.1, ...placeAt(100, 50) });
  controlOf('viewport').fire('wheel', { clientX: 0, clientY: 0, ctrlKey: true, deltaY: 1 });
  expect(viewTransform.scale).toBeCloseTo(1.1 * 0.94);
});

test('zooms with the buttons and stops at the limits', () => {
  controlOf('zoom-in').click();
  expect(viewTransform.scale).toBe(1.25);
  controlOf('zoom-out').click();
  expect(viewTransform.scale).toBe(1);
  for (let turn = 0; turn < 20; turn += 1) {
    controlOf('zoom-out').click();
  }
  expect(viewTransform.scale).toBe(0.04);
});

test('stays still under an open window', () => {
  const preventDefault = vi.fn<() => void>();
  coverPage(1);
  controlOf('viewport').fire('wheel', { clientX: 0, clientY: 0, deltaY: -1, preventDefault });
  controlOf('viewport').fire('pointerdown', { button: 0, cancelable: false, pointerId: 1 });
  controlOf('viewport').fire('pointerdown', { button: 0, pointerId: 1, preventDefault });
  finger('pointermove', 1, 90, 90);
  expect(viewTransform).toStrictEqual({ scale: 1, ...placeAt(100, 50) });
  expect(preventDefault).toHaveBeenCalledWith();
  coverPage(0);
});

test('selects a person with a tap and ignores the click that follows it', () => {
  const preventDefault = vi.fn<() => void>();
  tap(cardOf('father'));
  expect(viewState.selectedId).toBe('father');
  tap(cardOf('mother'));
  controlOf('person-panel').fire('click', { clientX: 12, clientY: 10, preventDefault });
  expect(preventDefault).not.toHaveBeenCalled();
});

test('swallows the click that a tap leaves on the panel', () => {
  const preventDefault = vi.fn<() => void>();
  const card = cardOf('father');
  pointAt(card);
  finger('pointerdown', 1, 10, 10);
  finger('pointerup', 1, 10, 10);
  controlOf('person-panel').fire('click', { clientX: 12, clientY: 10, preventDefault });
  expect(preventDefault).toHaveBeenCalledOnce();
  expect(viewState.selectedId).toBe('father');
  controlOf('person-panel').fire('click', { clientX: 12, clientY: 10, preventDefault });
  expect(preventDefault).toHaveBeenCalledOnce();
});

test('opens the siblings with a tap on their bud', () => {
  tap(controlLike({ data: { bud: 'siblings:child' }, inside: 'world' }));
  expect(personIdsIn({ inside: 'world', part: 'card' })).toContain('half');
});

test('asks for the missing parent with a tap on the empty place', () => {
  openWholePage({ search: '?view=lines' });
  const opening = watchSuggestionOpening();
  tap(controlLike({ data: { suggest: 'mother' }, inside: 'world' }));
  expect(opening).not.toHaveBeenCalled();
  vi.advanceTimersByTime(100);
  expect(opening).toHaveBeenCalledExactlyOnceWith('mother');
});

test('closes the panel with a tap on the empty tree only on a phone', () => {
  tap(cardOf('father'));
  tap(controlOf('world'));
  expect(viewState.selectedId).toBe('father');
  openWholePage({ isPhone: true });
  tap(cardOf('father'));
  tap(controlOf('world'));
  expect(viewState.selectedId).toBeNull();
  expect(controlOf('person-panel').hidden).toBe(true);
});

test.each([
  { key: 'Enter', selected: 'father' },
  { key: ' ', selected: 'father' },
  { key: 'a', selected: null },
])('answers the key "$key" on a card', ({ key, selected }) => {
  cardOf('father').fire('keydown', { key });
  expect(viewState.selectedId).toBe(selected);
});

test('goes into the panel with the keyboard and back to the card with Escape', () => {
  const focusSheet = vi.fn<() => void>();
  registerPageActions({ focusSheet });
  cardOf('father').fire('keydown', { key: 'Enter' });
  expect(focusSheet).toHaveBeenCalledOnce();
  controlOf('person-panel').fire('keydown', { key: 'a' });
  expect(viewState.selectedId).toBe('father');
  controlOf('person-panel').fire('keydown', { key: 'Escape' });
  expect(viewState.selectedId).toBeNull();
  expect(controlOf('person-panel').hidden).toBe(true);
  expect(PageElement.focused?.dataset.id).toBe('father');
});

test('opens a bud and an empty place with the keyboard', () => {
  controlLike({ data: { bud: 'siblings:child' }, inside: 'world' }).fire('keydown', {
    key: 'Enter',
  });
  expect(personIdsIn({ inside: 'world', part: 'card' })).toContain('half');
  expect(PageElement.focused?.dataset.bud).toBe('siblings:child');
  controlOf('viewport').fire('keydown', { key: 'Enter' });
  openWholePage({ search: '?view=lines' });
  const opening = watchSuggestionOpening();
  controlLike({ data: { suggest: 'mother' }, inside: 'world' }).fire('keydown', { key: ' ' });
  expect(opening).toHaveBeenCalledExactlyOnceWith('mother');
});

test('lights the family line of the person under the mouse', () => {
  cardOf('grandfather').fire('mouseover');
  expect(isDimmed('mother')).toBe(true);
  expect(isDimmed('father')).toBe(false);
  controlOf('viewport').fire('mouseleave');
  controlOf('viewport').fire('mouseleave');
  expect(isDimmed('mother')).toBe(false);
  expect(markedPersonIds('selected', { inside: 'world', part: 'card' })).toHaveLength(0);
});

test('lights the person under the mouse right after a drag', () => {
  finger('pointerdown', 1, 200, 200);
  finger('pointermove', 1, 240, 170);
  cardOf('grandfather').fire('mouseover');
  expect(isDimmed('mother')).toBe(false);
  finger('pointerup', 1, 240, 170);
  cardOf('grandfather').fire('mouseover');
  expect(isDimmed('mother')).toBe(true);
});

test('keeps the size when one of three fingers leaves', () => {
  finger('pointerdown', 1, 100, 100);
  finger('pointerdown', 2, 200, 100);
  finger('pointerdown', 3, 600, 100);
  finger('pointerup', 1, 100, 100);
  finger('pointermove', 3, 600, 100);
  expect(viewTransform).toStrictEqual({ scale: 1, ...placeAt(100, 50) });
  finger('pointerup', 2, 200, 100);
  finger('pointerup', 3, 600, 100);
});

test('keeps the panel when a second finger leaves a button over the tree', () => {
  openWholePage({ isPhone: true });
  tap(cardOf('father'));
  pointAt(controlOf('world'));
  finger('pointerdown', 1, 200, 200);
  finger('pointerup', 2, 10, 10);
  expect(viewState.selectedId).toBe('father');
  finger('pointercancel', 1, 200, 200);
});

test('keeps the size when the wheel only goes sideways', () => {
  controlOf('viewport').fire('wheel', { clientX: 100, clientY: 50, deltaX: 10, deltaY: 0 });
  expect(viewTransform).toStrictEqual({ scale: 1, ...placeAt(100, 50) });
});

test('opens the kinship of the two people of a link', () => {
  const people = { 'data-child': 'child', 'data-parent': 'father' };
  const limb = new PageElement('path', new Map(Object.entries(people)));
  const openKinshipPair = vi.fn<(pair: string) => void>();
  registerPageActions({ openKinshipPair });
  pointAt(limb);
  finger('pointerdown', 1, 200, 200);
  finger('pointerup', 1, 200, 200);
  expect(openKinshipPair).toHaveBeenCalledExactlyOnceWith('child,father');
  const sheet = controlOf('windows');
  sheet.attributes.set('data-screen', '');
  const preventDefault = vi.fn<() => void>();
  sheet.fire('click', { clientX: 201, clientY: 200, preventDefault });
  expect(preventDefault).toHaveBeenCalledOnce();
  expect(viewState.selectedId).toBeNull();
});
