import { expect, test } from 'vitest';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import { highlightView, render } from '#source/client/app/render';
import { viewState, ViewId } from '#source/client/app/view-state';
import { markedPersonIds, openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';

test.each<DrawnView>([
  { before: ViewId.FAN, look: { inside: 'world', part: 'card' }, view: ViewId.CANOPY },
  { before: ViewId.FAN, look: { inside: 'world', part: 'card' }, view: ViewId.LINES },
  {
    before: ViewId.CANOPY,
    look: { data: { quarters: anyValue }, inside: 'world' },
    view: ViewId.FAN,
  },
  {
    before: ViewId.CANOPY,
    look: { inside: 'reading-pane', part: 'portrait' },
    view: ViewId.FAMILY,
  },
  {
    before: ViewId.CANOPY,
    look: { data: { option: '20' }, inside: 'map-eras-list' },
    view: ViewId.MAP,
  },
  {
    before: ViewId.CANOPY,
    look: { data: { level: anyValue }, inside: 'reading-pane' },
    view: ViewId.GENERATIONS,
  },
])('draws the view $view and writes it in the address', ({ before, look, view }) => {
  const { history } = openWholePage();
  viewState.view = before;
  render(false);
  viewState.view = view;
  render(false);
  expect(controlsLike(look).length).toBeGreaterThan(0);
  expect(history.address.search).toBe(`?view=${view}`);
});

test.each([
  { look: { inside: 'world', part: 'card' }, search: '?view=canopy' },
  { look: { inside: 'world', role: 'button' }, search: '?view=fan' },
])('marks the selected person with $search', ({ search, look }) => {
  const { history } = openWholePage({ search });
  viewState.selectedId = 'father';
  highlightView();
  expect(markedPersonIds('selected', look)).toStrictEqual(['father']);
  expect(history.address.search).toBe(`${search}&person=father`);
});

type DrawnView = { before: ViewId; look: ElementLook; view: ViewId };
