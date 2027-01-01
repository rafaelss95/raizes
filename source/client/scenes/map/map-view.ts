import '#source/client/styles/map.css';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { MapSheet } from '#source/client/app/view-state';
import type { Point } from '#source/client/motion/curves';
import type { MapRegion } from '#source/client/scenes/map/map-groups';
import type { PlaceGroup, ShownPlaces } from '#source/client/scenes/map/map-types';
import { updateAddress } from '#source/client/app/address';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { MapEra, MapSheetKind, viewState } from '#source/client/app/view-state';
import { changeFilter, resetFilters } from '#source/client/controls/filter-changes';
import { allBranchIds } from '#source/client/family/branches';
import { family } from '#source/client/family/family-store';
import { lifeEvents } from '#source/client/family/life-events';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { addCameraGestures } from '#source/client/scenes/camera/camera-gestures';
import { placeZoom } from '#source/client/scenes/map/map-camera';
import { chosenPersonId } from '#source/client/scenes/map/map-choice';
import { mapRegions } from '#source/client/scenes/map/map-groups';
import {
  eraYears,
  peopleWithoutDate,
  peopleWithoutPlace,
  personPlaces,
  shownLegs,
  shownPlaces,
} from '#source/client/scenes/map/map-people';
import { sheetContent } from '#source/client/scenes/map/map-sheet';
import {
  changeCamera,
  currentCamera,
  currentLimits,
  currentZoom,
  flyTo,
  forgetCamera,
  groupAt,
  groupWithKey,
  measureStage,
  requestPaint,
  setStagePlaces,
  startRoute,
  zoomBy,
} from '#source/client/scenes/map/map-stage';
import { mapCopy } from '#source/client/texts/map-texts';
import { applyReadingLayout } from '#source/client/views/reading-layout';
import { isMapView } from '#source/client/views/shown-view';

const BUTTON_ZOOM = 1.8;
const CLOSEST_GROUP_ZOOM = 1400;
const DOUBLE_TAP_IN_MILLISECONDS = 320;
const DOUBLE_TAP_REACH_IN_PIXELS = 30;
const DOUBLE_TAP_ZOOM = 2.2;
const GROUP_ZOOM_STEP = 1.6;
const REGION_ZOOM = 300;
const ROUTE_ZOOM = 260;
const eraOrder = [
  MapEra.ALL,
  MapEra.OLDEST,
  MapEra.NINETEENTH_CENTURY,
  MapEra.EARLY_CENTURY,
  MapEra.RECENT,
];
const map: MapContent = { earlierSheets: [], lastTap: null, places: new Map(), regions: [] };

function renderMap(): void {
  if (!isMapView()) {
    return;
  }
  applyReadingLayout();
  map.places = shownPlaces();
  map.regions = mapRegions(map.places);
  renderControls();
  renderSheet();
  setStagePlaces(map.places, shownLegs());
  measureStage();
}

function showRoute(id: string): void {
  showSheet({ id, kind: MapSheetKind.ROUTE });
}

export function startMap(): void {
  registerPageActions({ renderMap, showRoute });
  forgetCamera();
  Object.assign(map, { earlierSheets: [], lastTap: null });
  const branches = family().branches.map(({ id, name }) => choiceHtml(id, name));
  mapElement('map-branches').innerHTML = [choiceHtml('', mapCopy.allBranches), branches]
    .flat()
    .join('');
  mapElement('map-eras').innerHTML = eraOrder
    .map((era) => choiceHtml(era, mapCopy.era(eraYears[era])))
    .join('');
  startFilters();
  startLists();
  startSheet();
  startSurface();
}

function chooseGroup({ placeIds }: PlaceGroup): void {
  const [placeId = ''] = placeIds;
  if (placeIds.length === 1) {
    showPlace(placeId, chosenPersonId() != null);
    return;
  }
  if (viewState.mapSheet != null && chosenPersonId() == null) {
    closeSheet();
  }
  flyTo(placeIds, CLOSEST_GROUP_ZOOM, currentZoom() * GROUP_ZOOM_STEP);
}

function choiceHtml(value: string, text: string): string {
  return `<button aria-pressed="false" class="map-choice" data-choice="${escapedHtml(value)}" type="button">${escapedHtml(text)}</button>`;
}

function chosenValue({ target }: Event, name: string): string | null {
  const button = target instanceof Element ? target.closest<HTMLElement>(`[data-${name}]`) : null;
  return button?.dataset[name] ?? null;
}

function closeSheet(): void {
  map.earlierSheets = [];
  viewState.mapSheet = null;
  renderSheet();
  requestPaint();
  updateAddress();
}

function flyToSheet({ id, kind }: MapSheet): void {
  switch (kind) {
    case MapSheetKind.OFF_MAP:
      break;
    case MapSheetKind.PLACE:
      flyTo([id], placeZoom(id, map.places));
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

function mapElement(name: string): HTMLElement {
  return elementOf(name, HTMLElement);
}

function renderControls(): void {
  const { branches, mapEra } = viewState;
  const [onlyBranch = ''] = branches.length === 1 ? branches : [];
  const isEveryBranch = branches.length === allBranchIds().length;
  syncChoices('map-branches', isEveryBranch || onlyBranch.length > 0 ? onlyBranch : null);
  syncChoices('map-eras', mapEra);
  const jumps = map.regions.map(({ name }, index) => jumpHtml(String(index), name));
  mapElement('map-jumps').innerHTML = [jumpHtml('', mapCopy.everything), jumps].flat().join('');
  mapElement('map-places').textContent = mapCopy.placesCount(map.places.size);
  mapElement('map-off').textContent = mapCopy.offMapCount(
    new Set([peopleWithoutPlace(), peopleWithoutDate()].flat()).size,
  );
  mapElement('map-empty').hidden = map.places.size > 0;
}

function jumpHtml(value: string, text: string): string {
  return `<button class="map-pill" data-jump="${value}" type="button">${escapedHtml(text)}</button>`;
}

function renderSheet(): void {
  const { mapSheet } = viewState;
  mapElement('map-sheet').classList.toggle('open', mapSheet != null);
  if (mapSheet == null) {
    return;
  }
  const { detail, html, title } = sheetContent(mapSheet, map.places);
  mapElement('map-sheet-title').textContent = title;
  mapElement('map-sheet-detail').textContent = detail;
  mapElement('map-sheet-list').innerHTML = html;
  mapElement('map-back').hidden = map.earlierSheets.length === 0;
  mapElement('map-see-person').hidden = chosenPersonId() == null;
}

function showEarlierSheet(): void {
  const sheet = map.earlierSheets.at(-1);
  if (sheet != null) {
    const earlier = map.earlierSheets.slice(0, -1);
    showSheet(sheet, false);
    map.earlierSheets = earlier;
    renderSheet();
  }
}

function showPlace(id: string, isKeepingEarlier: boolean): void {
  const personId = chosenPersonId();
  if (personId == null || map.places.get(id)?.visits.has(personId) === true) {
    showSheet({ id, kind: MapSheetKind.PLACE }, isKeepingEarlier);
  } else {
    flyTo([id], placeZoom(id, personPlaces(personId)));
  }
}

function showSheet(sheet: MapSheet, isKeepingEarlier = false): void {
  const { mapSheet } = viewState;
  map.earlierSheets =
    isKeepingEarlier && mapSheet != null ? [map.earlierSheets, mapSheet].flat() : [];
  viewState.mapSheet = sheet;
  renderSheet();
  mapElement('map-sheet-list').scrollTop = 0;
  mapElement('map-sheet-title').focus({ preventScroll: true });
  flyToSheet(sheet);
  requestPaint();
  updateAddress();
}

function startFilters(): void {
  mapElement('map-branches').addEventListener('click', (event) => {
    const branch = chosenValue(event, 'choice');
    if (branch != null) {
      changeFilter(() => {
        viewState.branches = branch.length === 0 ? allBranchIds() : [branch];
      });
    }
  });
  mapElement('map-eras').addEventListener('click', (event) => {
    const choice = chosenValue(event, 'choice');
    const era = eraOrder.find((option) => option === choice);
    if (era != null) {
      changeFilter(() => {
        viewState.mapEra = era;
      });
    }
  });
  mapElement('map-clear').addEventListener('click', resetFilters);
}

function startLists(): void {
  mapElement('map-journey').addEventListener('click', () => {
    pageAction('openJourney')();
  });
  mapElement('map-jumps').addEventListener('click', (event) => {
    const jump = chosenValue(event, 'jump');
    if (jump == null) {
      return;
    }
    closeSheet();
    if (jump.length === 0) {
      flyTo([...map.places.keys()]);
    } else {
      flyTo(map.regions[numberFrom(jump)]?.placeIds ?? [], REGION_ZOOM);
    }
  });
  mapElement('map-places').addEventListener('click', () => {
    showSheet({ id: '', kind: MapSheetKind.PLACES });
  });
  mapElement('map-off').addEventListener('click', () => {
    showSheet({ id: '', kind: MapSheetKind.OFF_MAP });
  });
  mapElement('map-zoom-in').addEventListener('click', () => {
    zoomBy(BUTTON_ZOOM);
  });
  mapElement('map-zoom-out').addEventListener('click', () => {
    zoomBy(1 / BUTTON_ZOOM);
  });
}

function startSheet(): void {
  mapElement('map-sheet-list').addEventListener('click', (event) => {
    const personId = chosenValue(event, 'route');
    const placeId = chosenValue(event, 'place');
    if (personId != null) {
      showSheet({ id: personId, kind: MapSheetKind.ROUTE }, true);
    } else if (placeId != null) {
      showPlace(placeId, true);
    }
  });
  mapElement('map-back').addEventListener('click', showEarlierSheet);
  mapElement('map-close').addEventListener('click', closeSheet);
  mapElement('map-see-person').addEventListener('click', () => {
    const personId = chosenPersonId();
    if (personId != null) {
      pageAction('selectPerson')(personId);
    }
  });
  mapElement('map-area').addEventListener('keydown', ({ key }) => {
    if (key === 'Escape' && viewState.mapSheet != null) {
      closeSheet();
    }
  });
}

function startSurface(): void {
  const canvas = elementOf('map-canvas', HTMLCanvasElement);
  addCameraGestures(canvas, {
    camera: () => {
      const camera = currentCamera();
      return camera == null ? null : { ...camera, middle: canvas.clientHeight / 2 };
    },
    change: changeCamera,
    limits: currentLimits,
    tap: tapMap,
  });
  mapElement('map-pins').addEventListener('click', (event) => {
    const group = groupWithKey(chosenValue(event, 'group') ?? undefined);
    if (group != null) {
      chooseGroup(group);
    }
  });
  new ResizeObserver(measureStage).observe(canvas);
  new MutationObserver(() => {
    if (isMapView()) {
      requestPaint();
    }
  }).observe(document.documentElement, { attributeFilter: ['data-theme'], attributes: true });
}

function syncChoices(name: string, chosen: string | null): void {
  for (const button of mapElement(name).querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.choice === chosen));
  }
}

function tapMap(point: Point): void {
  const group = groupAt(point);
  if (group != null) {
    chooseGroup(group);
    return;
  }
  const now = performance.now();
  const { lastTap } = map;
  const isDouble =
    lastTap != null &&
    now - lastTap.time < DOUBLE_TAP_IN_MILLISECONDS &&
    Math.hypot(lastTap.x - point.x, lastTap.y - point.y) < DOUBLE_TAP_REACH_IN_PIXELS;
  map.lastTap = isDouble ? null : { ...point, time: now };
  if (isDouble) {
    zoomBy(DOUBLE_TAP_ZOOM, point);
  }
}

type MapContent = {
  earlierSheets: ReadonlyArray<MapSheet>;
  lastTap: MapTap | null;
  places: ShownPlaces;
  regions: ReadonlyArray<MapRegion>;
};

type MapTap = Point & TapTime;

type TapTime = { time: number };
