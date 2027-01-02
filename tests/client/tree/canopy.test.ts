import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { PlacedPerson } from '#source/client/tree/canopy-types';
import { pageAction } from '#source/client/app/page-actions';
import { Reach, viewState } from '#source/client/app/view-state';
import { changeFilter, resetFilters } from '#source/client/controls/filter-changes';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { firmestFirst } from '#source/client/family/path-level';
import { treeCopy } from '#source/client/texts/tree-texts';
import { growTo, isPersonInCanopy, renderCanopy, toggleBud } from '#source/client/tree/canopy';
import { isGrouped } from '#source/client/tree/canopy-items';
import { cardSize } from '#source/client/tree/canopy-measures';
import { chosenBuds, currentCanopy } from '#source/client/tree/canopy-store';
import { viewTransform } from '#source/client/tree/layout-store';
import { focusOnPerson, revealHits } from '#source/client/tree/viewport';
import { markedPersonIds, openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { familyWithInnerCousins } from '#tests/support/inner-cousins';
import { familyWithPerson } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

const FRAME_IN_MILLISECONDS = 20;
const FAR_ANCESTOR = 'line-32';
const cards = { inside: 'world', part: 'card' };
const MOVED_IN_PIXELS = 9;
const screenMiddle = placeAt(500, 300);
const SIBLINGS_BUD = 'siblings:child';

function chooseConfirmations(levels: ReadonlyArray<LinkLevel>): void {
  changeFilter(() => {
    viewState.confirmations = levels;
  });
}

function screenLeftOf(id: string): number {
  const left = currentCanopy()?.positions.get(id)?.x ?? Number.NaN;
  return viewTransform.x + left * viewTransform.scale;
}

function familyWithFarAncestor(changes: Partial<Person>): Family {
  const people = wideFamily.people.map((person) =>
    person.id === FAR_ANCESTOR ? { ...person, ...changes } : person,
  );
  return { ...wideFamily, people };
}

function screenPlaceOf(id: string): Point {
  const placed = currentCanopy()?.placedPeople.find((person) => person.id === id);
  const middle = (placed?.y ?? Number.NaN) + (placed?.height ?? Number.NaN) / 2;
  return placeAt(
    Math.round(viewTransform.x + (placed?.x ?? Number.NaN) * viewTransform.scale),
    Math.round(viewTransform.y + middle * viewTransform.scale),
  );
}

function areOverlapping(one: PlacedPerson, other: PlacedPerson): boolean {
  const isBeside = Math.abs(one.x - other.x) < cardSize.width;
  return isBeside && Math.abs(one.y - other.y) < cardSize.height;
}

function overlappingPeople(): ReadonlyArray<string> {
  const people = (currentCanopy()?.placedPeople ?? []).filter((placed) => !isGrouped(placed));
  return people.flatMap((one, index) =>
    people.slice(index + 1).some((other) => areOverlapping(one, other)) ? [one.id] : [],
  );
}

beforeEach(() => {
  openWholePage();
});

test('opens and closes a bud around its owner', () => {
  const before = personIdsIn(cards);
  toggleBud(SIBLINGS_BUD);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(personIdsIn(cards)).toContain('half');
  expect(controlLike({ data: { bud: SIBLINGS_BUD } }).getAttribute('aria-expanded')).toBe('true');
  expect(controlLike({ data: { id: 'half' } }).animate.mock.calls.length).toBeGreaterThan(0);
  toggleBud(SIBLINGS_BUD);
  expect(personIdsIn(cards)).toStrictEqual(before);
});

test('closes the panel when a bud opens', () => {
  viewState.selectedId = 'father';
  pageAction('renderPanel')();
  toggleBud(SIBLINGS_BUD);
  expect(viewState.selectedId).toBeNull();
  expect(controlOf('person-panel').hidden).toBe(true);
});

test.each(['canopy', 'lines'])(
  'opens without the probable in %s, and with no empty place',
  (view) => {
    const family = familyWithPerson('father', { parentageProof: Proof.PROBABLE });
    openWholePage({ family, search: `?view=${view}` });
    expect(personIdsIn(cards)).toContain('father');
    expect(personIdsIn(cards)).not.toContain('grandfather');
    expect(controlsLike({ data: { suggest: 'father' }, inside: 'world' })).toHaveLength(0);
  },
);

test('moves the tag of a link together with its card', () => {
  const family = familyWithPerson('half', { parentageProof: Proof.PROBABLE });
  openWholePage({ family, search: '?confirmation=document,family,very-probable,probable' });
  toggleBud(SIBLINGS_BUD);
  expect(controlLike({ data: { linkTag: 'half' } }).animate.mock.calls.length).toBeGreaterThan(0);
});

test('ignores a bud that is not on the tree', () => {
  const before = personIdsIn(cards);
  toggleBud('siblings:stranger');
  expect(personIdsIn(cards)).toStrictEqual(before);
});

test('opens a bud without motion for who prefers less of it', () => {
  openWholePage({ isMotionReduced: true });
  toggleBud(SIBLINGS_BUD);
  expect(controlLike({ data: { id: 'half' } }).animate).not.toHaveBeenCalled();
});

test('fits what is open without opening the rest', () => {
  chosenBuds().set('parents:father', false);
  renderCanopy(false);
  controlOf('fit-button').click();
  expect(isPersonInCanopy('grandfather')).toBe(false);
  openWholePage({ search: '?view=fan' });
  Object.assign(viewTransform, placeAt(9999, 0));
  controlOf('fit-button').click();
  expect(viewTransform.x).not.toBe(9999);
});

test.each(['canopy', 'lines'])('opens and closes every limb of the %s', (view) => {
  openWholePage({ family: wideFamily, search: `?view=${view}` });
  const before = new Set(personIdsIn(cards));
  const button = controlOf('limbs-button');
  expect(button.textContent).toBe(treeCopy.openLimbs);
  button.click();
  const opened = personIdsIn(cards);
  expect(opened).toContain('cousin-descendant');
  expect(opened).toContain('line-64');
  expect(button.textContent).toBe(treeCopy.closeLimbs);
  button.click();
  const closed = personIdsIn(cards);
  expect(closed.length).toBeLessThanOrEqual(before.size);
  expect(closed).toContain('line-4');
  expect(closed).not.toContain('line-64');
  expect(button.textContent).toBe(treeCopy.openLimbs);
});

test('offers to open the limbs while one of them is closed', () => {
  const button = controlOf('limbs-button');
  button.click();
  expect(button.textContent).toBe(treeCopy.closeLimbs);
  toggleBud(String(controlLike({ data: { bud: anyValue } }).dataset.bud));
  expect(button.textContent).toBe(treeCopy.openLimbs);
});

test('keeps who is in the middle of the screen still while every limb opens', () => {
  openWholePage({ family: wideFamily });
  viewState.selectedId = 'line-1';
  focusOnPerson('line-2');
  const { scale } = viewTransform;
  const before = screenLeftOf('line-2');
  controlOf('limbs-button').click();
  expect(screenLeftOf('line-2')).toBeCloseTo(before);
  expect(viewTransform.scale).toBe(scale);
  expect(viewState.selectedId).toBeNull();
});

test.each(['canopy', 'lines'])('keeps the limbs of the %s when the filters change', (view) => {
  const family = familyWithFarAncestor({ parentageProof: Proof.PROBABLE });
  openWholePage({ family, search: `?view=${view}` });
  const button = controlOf('limbs-button');
  button.click();
  const opened = personIdsIn(cards);
  expect(opened).not.toContain('line-64');
  focusOnPerson('line-2');
  const before = screenLeftOf('line-2');
  chooseConfirmations(firmestFirst);
  expect(personIdsIn(cards)).toContain('line-64');
  expect(button.textContent).toBe(treeCopy.closeLimbs);
  expect(screenLeftOf('line-2')).toBeCloseTo(before);
  resetFilters();
  expect(new Set(personIdsIn(cards))).toStrictEqual(new Set(opened));
  expect(button.textContent).toBe(treeCopy.closeLimbs);
  expect(screenLeftOf('line-2')).toBeCloseTo(before);
});

test('keeps the limbs when the back button undoes a filter', () => {
  const family = familyWithFarAncestor({ parentageProof: Proof.PROBABLE });
  const { history } = openWholePage({ family });
  controlOf('limbs-button').click();
  const opened = personIdsIn(cards);
  history.pushState({ layers: [] }, '', '?view=canopy');
  chooseConfirmations(firmestFirst);
  expect(personIdsIn(cards)).toContain('line-64');
  history.go(-1);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(new Set(personIdsIn(cards))).toStrictEqual(new Set(opened));
  expect(controlOf('limbs-button').textContent).toBe(treeCopy.closeLimbs);
});

test('keeps an open limb when the filters change', () => {
  openWholePage({ family: wideFamily });
  toggleBud('parents:line-4');
  const shown = new Set(personIdsIn(cards));
  expect(shown).toContain('line-8');
  expect(shown).not.toContain('line-10');
  chooseConfirmations(firmestFirst);
  expect(new Set(personIdsIn(cards))).toStrictEqual(shown);
});

test('opens a closed limb only while a search leads to someone in it', () => {
  openWholePage({
    family: familyWithFarAncestor({ parentageProof: Proof.PROBABLE }),
    search: '?reach=complete',
  });
  chooseConfirmations(firmestFirst);
  expect(personIdsIn(cards)).toContain('line-64');
  toggleBud('parents:line-32');
  expect(personIdsIn(cards)).not.toContain('line-64');
  chooseConfirmations([LinkLevel.PROBABLE]);
  expect(personIdsIn(cards)).toContain('line-64');
  chooseConfirmations(firmestFirst);
  expect(personIdsIn(cards)).not.toContain('line-64');
});

test('lets a wider reach open what was closed', () => {
  openWholePage({ family: wideFamily });
  const button = controlOf('limbs-button');
  button.click();
  button.click();
  expect(personIdsIn(cards)).not.toContain('line-64');
  changeFilter(() => {
    viewState.reach = Reach.COMPLETE;
  });
  expect(personIdsIn(cards)).toContain('line-64');
});

test('leaves room around the start person when every relative is open', () => {
  openWholePage({ family: familyWithInnerCousins, search: '?reach=complete' });
  expect(personIdsIn(cards)).toContain('second-cousin-one');
  expect(overlappingPeople()).toStrictEqual([]);
});

test('draws again in the same place when it does not have to refit', () => {
  Object.assign(viewTransform, { scale: 1, ...placeAt(5, 5) });
  renderCanopy(false);
  expect(controlOf('camera').style.transform).toBe('translate(5px,5px) scale(1)');
});

test('grows only to who belongs to the tree', () => {
  expect(growTo('stranger')).toBe(false);
  expect(growTo('half')).toBe(true);
});

test('writes the flowers of a birthday on the card and on the bud', () => {
  openWholePage({ family: familyWithPerson('half', { shortBirth: 'n. 04/03/1999' }) });
  expect(controlLike({ inside: { data: { bud: SIBLINGS_BUD } }, tag: 'svg' })).toBeDefined();
  toggleBud(SIBLINGS_BUD);
  expect(controlLike({ inside: { data: { id: 'half' } }, tag: 'svg' })).toBeDefined();
});

test.each(['canopy', 'lines'])('grows the whole of a wide family in the %s', (view) => {
  openWholePage({ family: wideFamily, search: `?view=${view}&reach=complete` });
  const shown = personIdsIn(cards);
  expect(shown).toContain('cousin-descendant');
  expect(shown).toContain('sixth-below');
  expect(shown).toContain('line-64');
  expect(new Set(shown).size).toBe(shown.length);
  for (const card of controlsLike({ inside: 'world', part: 'card' })) {
    const isAway = card.classList.contains('away');
    expect(card.animate.mock.calls.length > 0).toBe(!isAway);
  }
});

test('leaves out the relatives of a branch that is turned off', () => {
  openWholePage({ family: wideFamily, search: '?reach=complete&branches=duna' });
  const shown = personIdsIn(cards);
  expect(shown).toContain('line-7');
  expect(shown).not.toContain('aunt');
  expect(shown).not.toContain('line-2');
});

test('puts the cards on a phone inside its width', () => {
  openWholePage({ family: wideFamily, isPhone: true, search: '?reach=siblings' });
  expect(personIdsIn(cards)).toContain('brother');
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

test('opens the way to the chosen confirmation and dims the others', () => {
  const changes: Readonly<Record<string, Partial<Person>>> = {
    [FAR_ANCESTOR]: { father: '', mother: '' },
    'line-16': { parentageProof: Proof.PROBABLE },
    'line-33': { father: '', mother: '' },
  };
  const people = wideFamily.people.map((person) => ({ ...person, ...changes[person.id] }));
  const family = { ...wideFamily, people };
  openWholePage({ family });
  expect(isPersonInCanopy(FAR_ANCESTOR)).toBe(false);
  openWholePage({ family, search: '?confirmation=probable' });
  expect(markedPersonIds('filter-hit', cards)).toStrictEqual([
    FAR_ANCESTOR,
    'line-33',
    'oldest-aunt',
  ]);
  expect(markedPersonIds('dimmed', cards)).toStrictEqual([]);
  expect(isPersonInCanopy(FAR_ANCESTOR)).toBe(true);
});

test('moves to a match of the filters only when none is on the screen', () => {
  const family = familyWithFarAncestor({ isDeceased: true });
  openWholePage({ family, search: '?reach=complete&life=deceased' });
  revealHits();
  expect(screenPlaceOf(FAR_ANCESTOR)).toStrictEqual(screenMiddle);
  Object.assign(viewTransform, placeAt(viewTransform.x + MOVED_IN_PIXELS, viewTransform.y));
  revealHits();
  expect(screenPlaceOf(FAR_ANCESTOR).x).toBe(screenMiddle.x + MOVED_IN_PIXELS);
});
