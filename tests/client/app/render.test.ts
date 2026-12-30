import { expect, test } from 'vitest';
import { highlightView, render } from '#source/client/app/render';
import { viewState, ViewId } from '#source/client/app/view-state';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';

test.each([
  { selector: '[data-element="world"] .card', view: ViewId.CANOPY },
  { selector: '[data-element="world"] .card', view: ViewId.LINES },
  { selector: '[data-element="world"] .sector', view: ViewId.FAN },
  { selector: '[data-element="reading-pane"] .portrait', view: ViewId.FAMILY },
  { selector: '[data-element="map-eras"] [data-choice="all"]', view: ViewId.MAP },
  { selector: '[data-element="reading-pane"] .generation', view: ViewId.GENERATIONS },
])('draws the view $view and writes it in the address', ({ selector, view }) => {
  const { history } = openWholePage();
  controlOf('world').textContent = '';
  viewState.view = view;
  render(false);
  expect(controlsMatching(selector).length).toBeGreaterThan(0);
  expect(history.address.search).toBe(`?view=${view}`);
});

test.each([
  { search: '?view=canopy', selector: '[data-element="world"] .card.selected' },
  { search: '?view=fan', selector: '[data-element="world"] .sector.selected' },
])('marks the selected person with $search', ({ search, selector }) => {
  const { history } = openWholePage({ search });
  viewState.selectedId = 'father';
  highlightView();
  expect(personIdsIn(selector)).toStrictEqual(['father']);
  expect(history.address.search).toBe(`${search}&person=father`);
});
