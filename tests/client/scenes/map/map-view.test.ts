import { expect, test, vi } from 'vitest';
import type { FilterChoices } from '#source/client/controls/filter-choices';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import { openPerson } from '#source/client/app/open-person';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { MapSheetKind, ViewId, viewState } from '#source/client/app/view-state';
import { resetFilters } from '#source/client/controls/filter-changes';
import { anyTrait } from '#source/client/family/person-traits';
import { currentPlaces, forgetMapContent } from '#source/client/scenes/map/map-content';
import { mapFilterFields } from '#source/client/scenes/map/map-filters';
import { closeSheet, listRoute, showSheet } from '#source/client/scenes/map/map-sheets';
import { switchView } from '#source/client/views/switch-view';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { mapFamily } from '#tests/support/map-family';

const LONG_ENOUGH = 3000;

function choose(name: string, choices: FilterChoices): void {
  const field = mapFilterFields().find((shown) => shown.name === name);
  expect.assert(field != null);
  field.choose(choices);
  vi.advanceTimersByTime(LONG_ENOUGH);
}

function openMap(search = '', look: WholePageLook = {}): ReturnType<typeof openWholePage> {
  const page = openWholePage({ family: mapFamily, search: `?view=map${search}`, ...look });
  vi.advanceTimersByTime(LONG_ENOUGH);
  return page;
}

function routeOf(id: string): object {
  return { id, kind: MapSheetKind.ROUTE };
}

test('shows the map, and hides the tree', () => {
  openMap();
  expect(controlOf('family-map').hidden).toBe(false);
  expect(controlOf('viewport').hidden).toBe(true);
  switchView(ViewId.FAN);
  expect(controlOf('family-map').hidden).toBe(true);
});

test('draws the places when the map opens from another view', () => {
  forgetMapContent();
  const { history } = openMap('', { search: '?view=canopy' });
  expect(currentPlaces().size).toBe(0);
  switchView(ViewId.MAP);
  expect(currentPlaces().size).toBe(4);
  expect(history.address.search).toBe('?view=map');
});

test('writes each sheet in the address', () => {
  const { history } = openMap('&place=harbor');
  expect(viewState.mapSheet).toStrictEqual({ id: 'harbor', kind: MapSheetKind.PLACE });
  listRoute('grandfather');
  expect(history.address.search).toBe('?view=map&route=grandfather');
  showSheet({ id: '', kind: MapSheetKind.PLACES });
  expect(history.address.search).toBe('?view=map&places');
  closeSheet();
  expect(history.address.search).toBe('?view=map');
});

test('filters by branch and by era, and clears both', () => {
  const { history } = openMap();
  choose('map-branches', ['bosque']);
  expect(viewState.branches).toStrictEqual(['bosque']);
  choose('map-eras', ['19']);
  expect(history.address.search).toBe('?view=map&branches=bosque&era=19');
  expect(currentPlaces().size).toBe(0);
  resetFilters();
  vi.advanceTimersByTime(LONG_ENOUGH);
  expect(viewState).toMatchObject({ branches: ['lago', 'bosque'], traits: anyTrait });
  expect(currentPlaces().size).toBe(4);
  choose('map-branches', ['lago']);
  choose('map-branches', null);
  expect(viewState.branches).toStrictEqual(['lago', 'bosque']);
  expect(history.address.search).toBe('?view=map');
});

test('follows a person from another view, also outside the chosen branches', () => {
  openMap('&branches=bosque');
  openPerson('father');
  expect(viewState).toMatchObject({ branches: ['lago', 'bosque'], selectedId: null });
  switchView(ViewId.FAMILY);
  expect(viewState).toMatchObject({ focusedId: 'father', mapSheet: null });
  switchView(ViewId.MAP);
  expect(viewState.mapSheet).toStrictEqual(routeOf('father'));
});

test('opens the address of a person with the sheet over the map', () => {
  openMap('&person=father');
  expect(viewState.mapSheet).toStrictEqual(routeOf('father'));
  expect(controlOf('person-panel').getAttribute('aria-label')).toContain('Beto Lago');
  openPerson('grandfather');
  expect(viewState.selectedId).toBeNull();
});

test('opens the sheet of the person on the route', () => {
  openMap('&route=grandfather');
  pageAction('selectPerson')('grandfather');
  vi.advanceTimersByTime(LONG_ENOUGH);
  expect(controlOf('person-panel').getAttribute('aria-label')).toContain('Gil Lago Filho');
});

test('opens the journey over the map', () => {
  openMap('', { isMotionReduced: true });
  pageAction('openJourney')();
  expect(openWindows().has(WindowName.JOURNEY)).toBe(true);
  closeWindow(WindowName.JOURNEY);
  expect(openWindows().has(WindowName.JOURNEY)).toBe(false);
  expect(viewState.view).toBe(ViewId.MAP);
});
