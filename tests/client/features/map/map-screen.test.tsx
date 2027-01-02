import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { MapSheetKind, ViewId, viewState } from '#source/client/app/view-state';
import { allBranchIds } from '#source/client/family/branches';
import { TraitKind } from '#source/client/family/person-traits';
import { mapStage, nameRoom } from '#source/client/scenes/map/map-stage';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { mapCopy } from '#source/client/texts/map-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { traitLabels } from '#source/client/texts/trait-texts';
import {
  click,
  filters,
  mapActions,
  openMap,
  pinLabels,
  pinPlace,
  pins,
  press,
  pressInSheet,
  refreshMap,
  resizeScreen,
  sheet,
  sheetGone,
  tapAt,
  title,
} from '#tests/client/features/map/map-page';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { openList } from '#tests/client/support/select-presses';
import { settled } from '#tests/client/windows/screen-page';
import { mapFamily } from '#tests/support/map-family';

const CORNER_IN_PIXELS = 5;
const FILTER_COUNT = 2;
const HALF_WIDTH_IN_PIXELS = 500;
const NAME_LINE_IN_PIXELS = 2;
const NAME_STEP_IN_PIXELS = 20;
const PLACE_COUNT = 3;
const ROOM_OVER_SHEET_IN_PIXELS = 290;
const TALL_HEIGHT_IN_PIXELS = 631;
const grandfatherRoute = { id: 'grandfather', kind: MapSheetKind.ROUTE };

function pixelsIn(pin: HTMLElement, name: string): number {
  return Number(pin.style.getPropertyValue(name).replace('px', ''));
}

function filterNamed(name: string): HTMLElement {
  return screen.getByRole('combobox', { name: new RegExp(name, 'u') });
}

function regionButton(): HTMLElement {
  const jumps = within(screen.getByRole('group', { name: pageCopy.mapJumps }));
  const [, region] = jumps.getAllByRole('button');
  expect.assert(region != null);
  return region;
}

function zoom(): number {
  const { camera, size } = mapStage.current();
  return size.width / (camera?.width ?? 1);
}

test('shows the places of the family', async () => {
  await openMap();
  expect(screen.getByRole('button', { name: '4 lugares' })).toBeVisible();
  expect(screen.getByRole('button', { name: '5 fora do mapa' })).toBeVisible();
  expect(screen.queryByText(pageCopy.mapEmpty)).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(pinLabels()).toContain('Ilha, 1 pessoa');
  expect(screen.getByText('Farol')).toBeVisible();
  expect(screen.queryByText('Longe')).toBeNull();
});

test('filters by branch and by era, and shows both again', async () => {
  await openMap();
  mapActions.redrawWithMotion.mockImplementationOnce((change) => change());
  expect(filters()).toStrictEqual([
    filterNamed(traitLabels[TraitKind.ERAS]),
    filterNamed(mapCopy.branches),
  ]);
  await openList(filterNamed(mapCopy.branches));
  const option = screen.getByRole('option', { name: /Bosque/u });
  await click(within(option).getByText(controlsCopy.onlyThis));
  expect(viewState.branches).toStrictEqual(['bosque']);
  expect(filterNamed(mapCopy.branches)).toHaveTextContent('Bosque');
  await settled(() => {
    viewState.branches = allBranchIds();
    viewState.traits = { ...viewState.traits, [TraitKind.ERAS]: ['19'] };
  });
  expect(filterNamed(mapCopy.branches)).toHaveTextContent(controlsCopy.allBranches);
  expect(filterNamed(traitLabels[TraitKind.ERAS])).not.toHaveTextContent(controlsCopy.allBranches);
});

test('takes the filters away with the map', async () => {
  await openMap();
  expect(filters()).toHaveLength(FILTER_COUNT);
  await settled(() => {
    viewState.view = ViewId.CANOPY;
  });
  expect(filters()).toHaveLength(0);
});

test('opens a place, one of its people, and goes back', async () => {
  await openMap({ sheet: { id: 'harbor', kind: MapSheetKind.PLACE } });
  expect(title()).toBe('Porto');
  expect(sheet().getByText('Ana Clara do Bosque Lago')).toBeVisible();
  await pressInSheet(/^Gil Lago Filho/u);
  expect(title()).toBe('Gil Lago Filho');
  expect(sheet().getByText(/Nascimento, por volta de 1930/u)).toBeVisible();
  expect(sheet().getByText(/Sepultamento, 1999/u)).toBeVisible();
  expect(sheet().getAllByText(mapCopy.familyTold)).not.toHaveLength(0);
  expect(sheet().getAllByText(mapCopy.probablePlace)).not.toHaveLength(0);
  expect(sheet().getByText(mapCopy.probablyHere)).toBeVisible();
  await pressInSheet(/Ilha/u);
  expect(title()).toBe('Ilha');
  await pressInSheet(pageCopy.mapBack);
  expect(title()).toBe('Gil Lago Filho');
  await pressInSheet(pageCopy.mapBack);
  expect(title()).toBe('Porto');
  await pressInSheet(pageCopy.close);
  await sheetGone();
});

test('offers the way back only when there is a sheet to go back to', async () => {
  await openMap({ sheet: { id: 'harbor', kind: MapSheetKind.PLACE } });
  expect(sheet().queryByRole('button', { name: pageCopy.mapBack })).toBeNull();
  await pressInSheet(/^Gil Lago Filho/u);
  expect(sheet().getByRole('button', { name: pageCopy.mapBack })).toBeVisible();
  await pressInSheet(pageCopy.mapBack);
  expect(sheet().queryByRole('button', { name: pageCopy.mapBack })).toBeNull();
});

test('stays on the route when the filters leave the person out of a stop', async () => {
  await openMap({ sheet: grandfatherRoute, traits: { [TraitKind.ERAS]: ['21'] } });
  await pressInSheet(/Ilha/u);
  expect(title()).toBe('Gil Lago Filho');
});

test('moves the focus to the title of each sheet that opens', async () => {
  await openMap();
  await press('4 lugares');
  expect(sheet().getByRole('heading', { level: 2 })).toHaveFocus();
  await pressInSheet(/^Ilha/u);
  expect(sheet().getByRole('heading', { level: 2, name: 'Ilha' })).toHaveFocus();
});

test('forgets a flight that another view interrupted', async () => {
  await openMap();
  preferMotion(MotionPreference.FREE);
  const first = pinLabels();
  const region = regionButton();
  await settled(() => {
    fireEvent.click(region);
    viewState.view = ViewId.FAN;
  });
  expect(pins()).toHaveLength(0);
  viewState.view = ViewId.MAP;
  await refreshMap();
  expect(pinLabels()).toStrictEqual(first);
});

test('opens the sheet of the person on the route', async () => {
  await openMap({ sheet: grandfatherRoute });
  await pressInSheet(pageCopy.mapSeePerson);
  expect(mapActions.selectPerson).toHaveBeenCalledWith('grandfather');
});

test('lists every place and everyone out of the map', async () => {
  await openMap({ traits: { [TraitKind.ERAS]: ['20'] } });
  await press('3 lugares');
  expect(sheet().getByText('3 lugares com estes filtros')).toBeVisible();
  expect(sheet().getAllByRole('button', { name: /pessoa/u })).toHaveLength(PLACE_COUNT);
  await press(/fora do mapa/u);
  expect(title()).toBe(mapCopy.offMap);
  expect(sheet().getByText(mapCopy.undatedHeading)).toBeVisible();
  expect(sheet().getByText(/Naturalidade, sem data/u)).toBeVisible();
  viewState.mapSheet = { id: 'aunt', kind: MapSheetKind.ROUTE };
  await refreshMap();
  expect(sheet().getByText(mapCopy.unknownPlace)).toBeVisible();
  await settled(() => {
    fireEvent.keyDown(screen.getByTestId('map-surface'), { key: 'a' });
  });
  expect(screen.getByRole('dialog')).toBeVisible();
  await settled(() => {
    fireEvent.keyDown(screen.getByTestId('map-surface'), { key: 'Escape' });
  });
  await sheetGone();
});

test('says so when the filters leave nobody, and clears them', async () => {
  await openMap({
    family: { ...mapFamily, isGuest: true },
    sheet: { id: 'island', kind: MapSheetKind.PLACE },
    traits: { [TraitKind.ERAS]: ['19'] },
  });
  expect(sheet().getByText(mapCopy.emptyPlace)).toBeVisible();
  expect(screen.getByText(pageCopy.mapEmpty)).toBeVisible();
  expect(pinLabels()).toStrictEqual([]);
  await press(/fora do mapa/u);
  expect(sheet().getByText(mapCopy.emptyOffMap)).toBeVisible();
  await press(pageCopy.mapClear);
  expect(mapActions.redrawWithMotion).toHaveBeenCalledOnce();
});

test('goes to a region and back to the whole map', async () => {
  await openMap({ sheet: { id: '', kind: MapSheetKind.PLACES } });
  const mapLabels = pinLabels();
  const region = regionButton();
  await click(region);
  expect(viewState.mapSheet).toBeNull();
  expect(pinLabels()).not.toStrictEqual(mapLabels);
  await press(mapCopy.everything);
  expect(pinLabels()).toStrictEqual(mapLabels);
});

test('opens the pin under the finger, and comes closer to a group', async () => {
  await openMap({ sheet: { id: '', kind: MapSheetKind.PLACES } });
  await tapAt(pinPlace(screen.getByRole('button', { name: 'Ilha, 1 pessoa' })));
  expect(title()).toBe('Ilha');
  await pressInSheet(pageCopy.close);
  await sheetGone();
  await press(mapCopy.everything);
  await press('4 lugares');
  const group = pins().find((pin) => pin.getAttribute('aria-label') !== 'Ilha, 1 pessoa');
  expect.assert(group != null);
  const before = zoom();
  await click(group);
  expect(viewState.mapSheet).toBeNull();
  expect(zoom()).toBeGreaterThan(before);
  expect(pins().length).toBeGreaterThan(1);
});

test('comes closer with the buttons, with two taps and with the wheel', async () => {
  await openMap();
  const first = zoom();
  await press(pageShellTexts.zoomIn);
  const closer = zoom();
  expect(closer).toBeGreaterThan(first);
  await press(pageShellTexts.zoomOut);
  expect(zoom()).toBeCloseTo(first);
  await tapAt({ left: CORNER_IN_PIXELS, top: CORNER_IN_PIXELS });
  await tapAt({ left: CORNER_IN_PIXELS, top: CORNER_IN_PIXELS });
  const tapped = zoom();
  expect(tapped).toBeGreaterThan(first);
  const wheel = { clientX: 500, clientY: 300, deltaY: 100 };
  await settled(() => {
    fireEvent.wheel(screen.getByTestId('map-surface'), wheel);
  });
  expect(zoom()).toBeLessThan(tapped);
});

test('opens a place by a tap on its name', async () => {
  await openMap({ traits: { [TraitKind.ERAS]: ['21'] } });
  const [pin] = pins();
  expect.assert(pin != null);
  const { left, top } = pinPlace(pin);
  await tapAt({
    left: left + pixelsIn(pin, '--name-left') + NAME_STEP_IN_PIXELS,
    top: top + pixelsIn(pin, '--name-top') + NAME_LINE_IN_PIXELS,
  });
  expect(screen.getByRole('dialog')).toBeVisible();
});

test('does not repeat the name of a place that is its own region', async () => {
  await openMap({ sheet: { id: 'child', kind: MapSheetKind.ROUTE } });
  expect(sheet().getAllByText(/Porto/u)).toHaveLength(1);
});

test('numbers the stops of a route', async () => {
  await openMap({ isSmallScreen: true, sheet: grandfatherRoute });
  const numbers = screen
    .getAllByTestId('map-pin-count')
    .flatMap(({ textContent }) => textContent.split('·'));
  expect(numbers.toSorted()).toStrictEqual(['1', '2', '3', '4']);
});

test('draws a route at once when motion is reduced', async () => {
  await openMap({ sheet: grandfatherRoute });
  expect(mapStage.current().routeProgress).toBe(1);
  expect(screen.getAllByTestId('map-route').length).toBeGreaterThan(0);
});

test('draws the route little by little when motion is free', async () => {
  await openMap();
  preferMotion(MotionPreference.FREE);
  await press('4 lugares');
  await pressInSheet(/^Ilha/u);
  await click(sheet().getByRole('button', { name: /^Gil Lago Filho/u }));
  await expect.poll(() => mapStage.current().routeProgress).toBe(1);
});

test('keeps the places when the screen changes size', async () => {
  await openMap();
  const before = zoom();
  resizeScreen(HALF_WIDTH_IN_PIXELS);
  await settled(() => {
    fireEvent(screen.getByTestId('map-surface'), new Event('resize'));
  });
  expect(mapStage.current().size.width).toBe(HALF_WIDTH_IN_PIXELS);
  expect(zoom()).toBeCloseTo(before);
  expect(pins().length).toBeGreaterThan(0);
});

test('measures the sheet in whole pixels, as the screen draws it', async () => {
  await openMap({ isSmallScreen: true, sheet: grandfatherRoute });
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(TALL_HEIGHT_IN_PIXELS);
  await settled(() => {
    fireEvent(screen.getByTestId('map-surface'), new Event('resize'));
  });
  expect(nameRoom().bottom).toBe(ROOM_OVER_SHEET_IN_PIXELS);
});

test('opens the journey over the map', async () => {
  await openMap();
  await press(pageCopy.mapJourney);
  expect(mapActions.openJourney).toHaveBeenCalledOnce();
});
