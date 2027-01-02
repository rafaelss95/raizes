import type { MapSheet } from '#source/client/app/view-state';
import type { PlaceGroup } from '#source/client/scenes/map/map-types';
import { updateAddress } from '#source/client/app/address';
import { Store } from '#source/client/app/store';
import { MapSheetKind, viewState } from '#source/client/app/view-state';
import { lifeEvents } from '#source/client/family/life-events';
import { placeZoom } from '#source/client/scenes/map/map-camera';
import { chosenPersonId } from '#source/client/scenes/map/map-choice';
import { currentPlaces } from '#source/client/scenes/map/map-content';
import { personPlaces } from '#source/client/scenes/map/map-people';
import { currentZoom, flyTo, startRoute } from '#source/client/scenes/map/map-stage';

const CLOSEST_GROUP_ZOOM = 1400;
const GROUP_ZOOM_STEP = 1.6;
const ROUTE_ZOOM = 260;
const start: SheetTrail = { earlier: [], openCount: 0 };
export const sheetTrail = new Store<SheetTrail>(start);

export function chooseGroup({ placeIds }: PlaceGroup): void {
  const [placeId = ''] = placeIds;
  if (placeIds.length === 1) {
    showPlace(placeId, chosenPersonId() == null ? showSheet : showNextSheet);
    return;
  }
  if (viewState.mapSheet != null && chosenPersonId() == null) {
    closeSheet();
  }
  flyTo(placeIds, CLOSEST_GROUP_ZOOM, currentZoom() * GROUP_ZOOM_STEP);
}

export function closeSheet(): void {
  viewState.mapSheet = null;
  sheetTrail.change({ ...sheetTrail.current(), earlier: [] });
  updateAddress();
}

export function forgetSheets(): void {
  sheetTrail.change(start);
}

export function listRoute(id: string): void {
  showNextSheet({ id, kind: MapSheetKind.ROUTE });
}

export function listStop(placeId: string): void {
  showPlace(placeId, showNextSheet);
}

export function showEarlierSheet(): void {
  const { earlier } = sheetTrail.current();
  const sheet = earlier.at(-1);
  if (sheet != null) {
    openSheet(sheet, earlier.slice(0, -1));
  }
}

export function showSheet(sheet: MapSheet): void {
  openSheet(sheet, []);
}

function flyToSheet({ id, kind }: MapSheet): void {
  switch (kind) {
    case MapSheetKind.OFF_MAP:
      break;
    case MapSheetKind.PLACE:
      flyTo([id], placeZoom(id, currentPlaces()));
      break;
    case MapSheetKind.PLACES:
      break;
    case MapSheetKind.ROUTE:
      flyTo(
        lifeEvents(id).map(({ placeId }) => placeId),
        ROUTE_ZOOM,
      );
      startRoute();
      break;
  }
}

function openSheet(sheet: MapSheet, earlier: ReadonlyArray<MapSheet>): void {
  viewState.mapSheet = sheet;
  sheetTrail.change({ earlier, openCount: sheetTrail.current().openCount + 1 });
  flyToSheet(sheet);
  updateAddress();
}

function showNextSheet(sheet: MapSheet): void {
  const { mapSheet } = viewState;
  openSheet(sheet, mapSheet == null ? [] : [sheetTrail.current().earlier, mapSheet].flat());
}

function showPlace(id: string, show: (sheet: MapSheet) => void): void {
  const personId = chosenPersonId();
  if (personId == null || currentPlaces().get(id)?.visits.has(personId) === true) {
    show({ id, kind: MapSheetKind.PLACE });
  } else {
    flyTo([id], placeZoom(id, personPlaces(personId)));
  }
}

type SheetTrail = { earlier: ReadonlyArray<MapSheet>; openCount: number };
