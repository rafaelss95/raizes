import { beforeEach, expect, test, vi } from 'vitest';
import type { Point } from '#source/client/motion/curves';
import { renderCanopy } from '#source/client/tree/canopy';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { viewTransform } from '#source/client/tree/layout-store';
import { moveView, showView } from '#source/client/tree/viewport';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { wideFamily } from '#tests/support/wide-family';

const FAR_ANCESTOR = 'line-64';
const SCREEN_HEIGHT_IN_PIXELS = 600;
const SCREEN_WIDTH_IN_PIXELS = 1000;
const START_PERSON = 'line-1';
const STEPS = 12;
const cards = { inside: 'world', part: 'card' };

function avatarCount(id: string): number {
  return controlsLike({ inside: { data: { id } }, part: 'avatar' }).length;
}

function isAway(id: string): boolean {
  return controlLike({ data: { id } }).classList.contains('away');
}

function placeOf(id: string): Place {
  const placed = currentCanopy()?.placedPeople.find((person) => person.id === id);
  return { left: placed?.x ?? Number.NaN, top: placed?.y ?? Number.NaN };
}

function scrollTree(scrollLeft: number, scrollTop: number): void {
  const viewport = controlOf('viewport');
  Object.assign(viewport, { scrollLeft, scrollTop });
  viewport.fire('scroll');
}

function showPerson(id: string, scale: number, shouldAnimate = false): void {
  const { left, top } = placeOf(id);
  const middle = { left: SCREEN_WIDTH_IN_PIXELS / 2, top: SCREEN_HEIGHT_IN_PIXELS / 2 };
  const view = placeAt(middle.left - left * scale, middle.top - top * scale);
  showView({ scale, ...view }, shouldAnimate);
}

function restingOnScreen(): ReadonlyArray<string> {
  const places = new Map(
    (currentCanopy()?.placedPeople ?? []).map(({ id, ...place }) => [id, screenPlaceOf(place)]),
  );
  return controlsLike(cards).flatMap(({ classList, dataset }) => {
    const { id = '' } = dataset;
    const { left = -1, top = -1 } = places.get(id) ?? {};
    const isOnScreen =
      left > 0 && left < SCREEN_WIDTH_IN_PIXELS && top > 0 && top < SCREEN_HEIGHT_IN_PIXELS;
    return isOnScreen && classList.contains('away') ? [id] : [];
  });
}

function screenPlaceOf(place: Point): Place {
  const { scale } = viewTransform;
  return { left: viewTransform.x + place.x * scale, top: viewTransform.y + place.y * scale };
}

beforeEach(() => {
  openWholePage({ family: wideFamily, search: '?reach=complete' });
  scrollTree(0, 0);
  showPerson(START_PERSON, 2);
});

test('rests the parts that are far from the screen', () => {
  expect(isAway(START_PERSON)).toBe(false);
  expect(isAway(FAR_ANCESTOR)).toBe(true);
  showPerson(FAR_ANCESTOR, 2);
  expect(isAway(START_PERSON)).toBe(true);
  expect(isAway(FAR_ANCESTOR)).toBe(false);
});

test.each(['canopy', 'lines'])('never rests a card on the screen while the %s moves', (view) => {
  openWholePage({ family: wideFamily, search: `?view=${view}&reach=complete` });
  showPerson(START_PERSON, 1);
  const start = { ...viewTransform };
  showPerson(FAR_ANCESTOR, 2);
  const end = { ...viewTransform };
  const between = (from: number, to: number, step: number): number =>
    from + ((to - from) * step) / STEPS;
  const found = Array.from({ length: STEPS + 1 }, (_item, step) => {
    const scale = between(start.scale, end.scale, step);
    const place = placeAt(between(start.x, end.x, step), between(start.y, end.y, step));
    showView({ scale, ...place }, false);
    return restingOnScreen();
  });
  expect(found.flat()).toStrictEqual([]);
  expect(isAway(FAR_ANCESTOR)).toBe(false);
});

test('keeps both ends of an animated move until the next one', () => {
  showPerson(FAR_ANCESTOR, 2, true);
  expect(isAway(START_PERSON)).toBe(false);
  expect(isAway(FAR_ANCESTOR)).toBe(false);
  showPerson(FAR_ANCESTOR, 2);
  expect(isAway(START_PERSON)).toBe(true);
});

test('writes inside a card only when it comes near the screen, and only once', () => {
  renderCanopy(false);
  expect(avatarCount(FAR_ANCESTOR)).toBe(0);
  expect(controlLike({ data: { id: FAR_ANCESTOR } }).getAttribute('aria-label')).not.toBe('');
  showPerson(FAR_ANCESTOR, 2);
  expect(avatarCount(FAR_ANCESTOR)).toBe(1);
  showPerson(START_PERSON, 2);
  showPerson(FAR_ANCESTOR, 2);
  expect(avatarCount(FAR_ANCESTOR)).toBe(1);
});

test('empties the far cards when the tree is drawn again', () => {
  showPerson(FAR_ANCESTOR, 2);
  showPerson(START_PERSON, 2);
  renderCanopy(false);
  expect(avatarCount(FAR_ANCESTOR)).toBe(0);
});

test('keeps the cards as they are while the tree only moves', () => {
  const card = controlLike({ data: { id: START_PERSON } });
  const label = vi.spyOn(card, 'setAttribute');
  for (let step = 0; step < STEPS; step += 1) {
    moveView(step, step, false);
  }
  expect(label).not.toHaveBeenCalled();
});

test('follows the page when the focus scrolls the tree', () => {
  const { left, top } = placeOf(FAR_ANCESTOR);
  scrollTree(viewTransform.x + left * 2, viewTransform.y + top * 2);
  expect(isAway(FAR_ANCESTOR)).toBe(false);
});

test('leaves the other views alone', () => {
  openWholePage({ family: wideFamily, search: '?view=fan' });
  showView({ scale: 2, ...placeAt(0, 0) }, false);
  expect(personIdsIn(cards)).toStrictEqual([]);
});

type Place = { left: number; top: number };
