import { beforeEach, expect, test, vi } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { growTo, isPersonInCanopy, renderCanopy, toggleBud } from '#source/client/tree/canopy';
import { chosenBuds, currentCanopy } from '#source/client/tree/canopy-store';
import { viewTransform } from '#source/client/tree/layout-store';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
} from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { familyWithPerson } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

const FRAME_IN_MILLISECONDS = 20;
const SIBLINGS_BUD = 'siblings:child';

function screenLeftOf(id: string): number {
  const left = currentCanopy()?.positions.get(id)?.x ?? Number.NaN;
  return viewTransform.x + left * viewTransform.scale;
}

beforeEach(() => {
  openWholePage();
});

test('opens and closes a bud around its owner', () => {
  const before = personIdsIn('[data-element="world"] .card');
  toggleBud(SIBLINGS_BUD);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(personIdsIn('[data-element="world"] .card')).toContain('half');
  expect(controlMatching(`[data-bud="${SIBLINGS_BUD}"]`).getAttribute('aria-expanded')).toBe(
    'true',
  );
  expect(controlMatching('[data-id="half"]').animate).toHaveBeenCalledOnce();
  toggleBud(SIBLINGS_BUD);
  expect(personIdsIn('[data-element="world"] .card')).toStrictEqual(before);
});

test('closes the panel when a bud opens', () => {
  viewState.selectedId = 'father';
  pageAction('renderPanel')();
  toggleBud(SIBLINGS_BUD);
  expect(viewState.selectedId).toBeNull();
  expect(controlOf('person-panel').hidden).toBe(true);
});

test('moves the tag of a link together with its card', () => {
  toggleBud(SIBLINGS_BUD);
  expect(controlMatching('[data-link-tag="half"]').animate).toHaveBeenCalledOnce();
});

test('ignores a bud that is not on the tree', () => {
  const before = personIdsIn('[data-element="world"] .card');
  toggleBud('siblings:stranger');
  expect(personIdsIn('[data-element="world"] .card')).toStrictEqual(before);
});

test('opens a bud without motion for who prefers less of it', () => {
  openWholePage({ isMotionReduced: true });
  toggleBud(SIBLINGS_BUD);
  expect(controlMatching('[data-id="half"]').animate).not.toHaveBeenCalled();
});

test('shows every ancestor with one button', () => {
  chosenBuds().set('parents:father', false);
  expect(isPersonInCanopy('grandfather')).toBe(false);
  controlOf('fit-button').click();
  expect(isPersonInCanopy('grandfather')).toBe(true);
  openWholePage({ search: '?view=fan' });
  Object.assign(viewTransform, placeAt(9999, 0));
  controlOf('fit-button').click();
  expect(viewTransform.x).not.toBe(9999);
});

test('draws again in the same place when it does not have to refit', () => {
  Object.assign(viewTransform, { scale: 1, ...placeAt(5, 5) });
  renderCanopy(false);
  expect(controlOf('world').style.transform).toBe('translate(5px,5px) scale(1)');
});

test('grows only to who belongs to the tree', () => {
  expect(growTo('stranger')).toBe(false);
  expect(growTo('half')).toBe(true);
});

test('writes the flowers of a birthday on the card and on the bud', () => {
  openWholePage({ family: familyWithPerson('half', { shortBirth: 'n. 04/03/1999' }) });
  expect(controlMatching(`[data-bud="${SIBLINGS_BUD}"] svg`)).toBeDefined();
  toggleBud(SIBLINGS_BUD);
  expect(controlMatching('[data-id="half"] svg')).toBeDefined();
});

test.each(['canopy', 'lines'])('grows the whole of a wide family in the %s', (view) => {
  openWholePage({ family: wideFamily, search: `?view=${view}&reach=complete` });
  const shown = personIdsIn('[data-element="world"] .card');
  expect(shown).toContain('cousin-descendant');
  expect(shown).toContain('sixth-below');
  expect(shown).toContain('line-64');
  expect(new Set(shown).size).toBe(shown.length);
  for (const card of controlsMatching('[data-element="world"] .card')) {
    expect(card.animate).toHaveBeenCalledOnce();
  }
});

test('leaves out the relatives of a branch that is turned off', () => {
  openWholePage({ family: wideFamily, search: '?reach=complete&branches=duna' });
  const shown = personIdsIn('[data-element="world"] .card');
  expect(shown).toContain('line-7');
  expect(shown).not.toContain('aunt');
  expect(shown).not.toContain('line-2');
});

test('puts the cards on a phone inside its width', () => {
  openWholePage({ family: wideFamily, isPhone: true, search: '?reach=siblings' });
  expect(personIdsIn('[data-element="world"] .card')).toContain('brother');
  expect(viewTransform.scale).toBeGreaterThanOrEqual(0.84);
});

test('forgets the frame of a bud that closes before it comes', () => {
  Object.assign(viewTransform, { scale: 1, ...placeAt(9999, 0) });
  toggleBud(SIBLINGS_BUD);
  toggleBud(SIBLINGS_BUD);
  const closed = { ...viewTransform };
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(viewTransform).toStrictEqual(closed);
});

test('keeps the owner of a bud still between the small cards of the lines', () => {
  openWholePage({ family: wideFamily, search: '?view=lines' });
  const before = screenLeftOf('line-8');
  toggleBud('parents:line-8');
  expect(isPersonInCanopy('line-16')).toBe(true);
  expect(screenLeftOf('line-8')).toBeCloseTo(before);
});
