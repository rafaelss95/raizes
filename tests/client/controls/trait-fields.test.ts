import { expect, test } from 'vitest';
import { viewState, ViewId } from '#source/client/app/view-state';
import { anyTrait, TraitKind } from '#source/client/family/person-traits';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsLike, press } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { mapFamily } from '#tests/support/map-family';

const CENTURY_LIST = 'era-trait-list';

test('draws the fields when the drawer opens, each in its place', () => {
  openWholePage({ family: mapFamily });
  expect(controlOf('first-trait-fields').textContent).toBe('');
  controlOf('filters-button').click();
  const fields = ['first-trait-fields', 'last-trait-fields'].map((inside) =>
    controlsLike({ attributes: { 'aria-haspopup': anyValue }, inside }).map(
      ({ dataset }) => dataset.element,
    ),
  );
  expect(fields).toStrictEqual([
    ['documented-trait-button', 'era-trait-button', 'from-trait-button', 'news-trait-button'],
    ['life-trait-button', 'surname-trait-button'],
  ]);
});

test('hides who is out of the choice and restores everyone', () => {
  const { history } = openWholePage({ family: mapFamily });
  controlOf('filters-button').click();
  press({ inside: { data: { option: '21' }, inside: CENTURY_LIST }, part: 'only' });
  expect(viewState.traits).toStrictEqual({ ...anyTrait, [TraitKind.ERAS]: ['21'] });
  expect(history.address.search).toContain('era=21');
  expect(controlOf('filters-badge').textContent).toBe('1');
  expect(controlOf('era-trait-button').dataset.filtered).toBe('true');
  expect(personIdsIn({ inside: 'world', part: 'card' })).toStrictEqual(['child']);
  controlOf('filters-reset').click();
  expect(viewState.traits).toStrictEqual(anyTrait);
  expect(controlOf('era-trait-button').dataset.filtered).toBe('false');
});

test('offers a guest no filter by documents', () => {
  openWholePage({ family: { ...mapFamily, isGuest: true }, search: '?filters' });
  const names = controlsLike({
    attributes: { 'aria-haspopup': anyValue },
    inside: 'first-trait-fields',
  }).map(({ dataset }) => dataset.element);
  expect(names).toStrictEqual(['era-trait-button', 'from-trait-button']);
});

test('draws no field in the family view before the drawer opens', () => {
  openWholePage({ family: mapFamily, search: `?view=${ViewId.FAMILY}` });
  expect(controlOf('last-trait-fields').textContent).toBe('');
});
