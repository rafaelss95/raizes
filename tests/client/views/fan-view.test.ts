import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { viewState } from '#source/client/app/view-state';
import { FamilySide, Proof } from '#source/client/family/family-types';
import { viewTransform } from '#source/client/tree/layout-store';
import { clearFanFamily, isFanFamilyChosen } from '#source/client/views/fan-families';
import { frameFan, highlightFanFamilies, renderFan } from '#source/client/views/fan-view';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  markedControls,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue, elementsLike } from '#tests/client/scenes/fakes/element-look';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

const slice = { data: { quarters: anyValue }, inside: 'world' };
const MOVED_IN_PIXELS = 9;
const PAIR = 2;
const movedPlace = { left: 3, top: 4 };
const branchByGrandparent: Family = {
  ...sceneFamily,
  branches: [
    {
      basePeople: ['grandfather'],
      explanation: '',
      id: 'lago',
      name: 'Lago',
      side: FamilySide.FATHER,
    },
    {
      basePeople: ['grandmother'],
      explanation: '',
      id: 'serra',
      name: 'Serra',
      side: FamilySide.FATHER,
    },
  ],
};

function litSlices(): ReadonlyArray<FakeElement> {
  const marks = ['dimmed', 'left-out', 'on-the-way'];
  return controlsLike(slice).filter(
    ({ classList }) => !marks.some((mark) => classList.contains(mark)),
  );
}

function litFamilies(): ReadonlyArray<string | undefined> {
  return controlsLike({ attributes: { 'aria-pressed': 'true' }, inside: 'fan-families' }).map(
    ({ dataset }) => dataset.grandparent,
  );
}

function toggleFamily(id: string): void {
  controlLike({ data: { grandparent: id }, inside: 'fan-families' }).fire('click');
}

test('draws the ancestors around the start person', () => {
  openWholePage({ search: '?view=fan' });
  expect(
    controlsLike({ data: { id: anyValue }, inside: 'world', role: 'button' }).map(
      ({ dataset }) => dataset.id,
    ),
  ).toContain('grandmother');
  expect(controlsLike({ data: { suggest: 'mother' }, inside: 'world' })).toHaveLength(PAIR);
  expect(controlOf('world').style.width).toMatch(/rem$/u);
});

test('marks with an arc the probable parents', () => {
  const family = familyWithPerson('father', { parentageProof: Proof.PROBABLE });
  openWholePage({ family, search: '?view=fan' });
  expect(controlsLike({ inside: 'world', part: 'weak-link-arc' }).length).toBeGreaterThan(0);
});

test('lights the family of one grandparent at a time', () => {
  openWholePage({ search: '?view=fan' });
  expect(litFamilies()).toStrictEqual(['grandfather', 'grandmother']);
  expect(isFanFamilyChosen()).toBe(false);
  toggleFamily('grandmother');
  expect(litFamilies()).toStrictEqual(['grandfather']);
  expect(isFanFamilyChosen()).toBe(true);
  expect(markedControls('dimmed', slice).length).toBeGreaterThan(0);
  clearFanFamily();
  highlightFanFamilies();
  expect(litFamilies()).toHaveLength(PAIR);
  controlOf('fan-families').click();
  expect(litFamilies()).toHaveLength(PAIR);
});

test('filters by branch when each grandparent began one', () => {
  openWholePage({ family: branchByGrandparent, search: '?view=fan' });
  toggleFamily('grandmother');
  expect(viewState.branches).toStrictEqual(['lago']);
  expect(litFamilies()).toStrictEqual(['grandfather']);
  expect(isFanFamilyChosen()).toBe(false);
  toggleFamily('grandfather');
  expect(viewState.branches).toStrictEqual(['lago', 'serra']);
});

test('has no chosen family outside the fan', () => {
  openWholePage();
  expect(isFanFamilyChosen()).toBe(false);
});

test('draws the fan again when the screen changes its size', () => {
  openWholePage({ search: '?view=fan' });
  Object.assign(controlOf('viewport').bounds, { bottom: 900, height: 900, width: 500 });
  const before = controlOf('world').style.height;
  frameFan();
  expect(controlOf('world').style.height).not.toBe(before);
  expect(viewTransform).toMatchObject({ scale: 1, ...placeAt(0, viewTransform.y) });
  Object.assign(controlOf('viewport').bounds, { width: 0 });
  Object.assign(viewTransform, placeAt(MOVED_IN_PIXELS, 0));
  frameFan();
  expect(viewTransform.x).toBe(MOVED_IN_PIXELS);
});

test('keeps the place of the fan when it does not have to refit', () => {
  openWholePage({ search: '?view=fan' });
  Object.assign(viewTransform, { scale: 2, ...placeAt(movedPlace.left, movedPlace.top) });
  renderFan(false);
  expect(controlOf('camera').style.transform).toBe(
    `translate(${movedPlace.left}px,${movedPlace.top}px) scale(1)`,
  );
  expect(controlOf('world').style.transform).toBe('scale(2)');
});

test('draws six generations of ancestors with their names and years', () => {
  openWholePage({ family: wideFamily, search: '?view=fan' });
  const shown = controlsLike({ data: { id: anyValue }, inside: 'world', role: 'button' }).map(
    ({ dataset }) => dataset.id,
  );
  expect(shown).toContain('line-2');
  expect(shown).toContain('line-127');
  expect(controlLike({ inside: 'world', tag: 'textPath' }).textContent).not.toBe('');
});

test('writes the branches of the chosen family in the address', () => {
  const { history } = openWholePage({ family: branchByGrandparent, search: '?view=fan' });
  toggleFamily('grandmother');
  expect(history.address.searchParams.get('branches')).toBe('lago');
  toggleFamily('grandmother');
  expect(history.address.searchParams.has('branches')).toBe(false);
});

test('turns a couple that began one branch on and off together', () => {
  openWholePage({ family: wideFamily, search: '?view=fan' });
  toggleFamily('line-4');
  expect(viewState.branches).toStrictEqual(['duna']);
  expect(litFamilies()).toStrictEqual(['line-6', 'line-7']);
  toggleFamily('line-5');
  expect(viewState.branches).toStrictEqual(['rocha', 'duna']);
  expect(litFamilies()).toStrictEqual(['line-4', 'line-5', 'line-6', 'line-7']);
});

test('lights only who is in of the chosen confirmation', () => {
  const family = familyWithPerson('father', { parentageProof: Proof.PROBABLE });
  openWholePage({ family, search: '?view=fan&confirmation=probable' });
  const lit = litSlices().flatMap((element) => elementsLike({ role: 'button' }, element));
  expect(lit.map(({ dataset }) => dataset.id)).toStrictEqual(['grandfather', 'grandmother']);
});

test('leaves the probable unlit at first', () => {
  const family = familyWithPerson('father', { parentageProof: Proof.PROBABLE });
  openWholePage({ family, search: '?view=fan' });
  const lit = litSlices().flatMap((element) => elementsLike({ role: 'button' }, element));
  const ids = lit.map(({ dataset }) => dataset.id);
  expect(ids).toContain('father');
  expect(ids).not.toContain('grandfather');
});
