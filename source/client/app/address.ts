import { openWindows, watchWindows } from '#source/client/app/open-windows';
import { addressState, shownAddress, shownPersonId } from '#source/client/app/page-address';

const PERSON_LAYER = 'person';
const visit: Visit = { isClosing: false, isReading: false, layers: [] };

export function readAddress(readState: () => void): void {
  visit.isReading = true;
  readState();
  visit.isReading = false;
  replaceAddress();
}

export function startAddress(readState: () => void): void {
  visit.layers = layersIn(history.state);
  watchWindows(updateAddress);
  addEventListener('popstate', ({ state }) => {
    visit.layers = layersIn(state);
    if (visit.isClosing) {
      visit.isClosing = false;
      updateAddress();
      return;
    }
    visit.isReading = true;
    readState();
    visit.isReading = false;
    if (newWindow() == null) {
      replaceAddress();
    } else {
      updateAddress();
    }
  });
}

export function updateAddress(): void {
  if (visit.isReading || visit.isClosing) {
    return;
  }
  const lastOpen = visit.layers.findLastIndex((layer) => isLayerOpen(layer));
  const closedCount = visit.layers.length - 1 - lastOpen;
  const layer = newWindow() ?? newPerson();
  if (closedCount > 0) {
    visit.isClosing = true;
    history.go(-closedCount);
  } else if (layer == null) {
    replaceAddress();
  } else {
    visit.layers = [...visit.layers, layer];
    history.pushState({ layers: visit.layers }, '', shownAddress());
  }
}

function isLayerOpen(layer: string): boolean {
  return layer === PERSON_LAYER
    ? shownPersonId() != null
    : new Set<string>(openWindows().keys()).has(layer);
}

function layersIn(state: unknown): ReadonlyArray<string> {
  return typeof state === 'object' &&
    state != null &&
    'layers' in state &&
    Array.isArray(state.layers)
    ? state.layers.map(String)
    : [];
}

function newPerson(): string | null {
  const personId = shownPersonId();
  return personId == null || personId === addressState(location.search).personId
    ? null
    : PERSON_LAYER;
}

function newWindow(): string | null {
  const { windows } = addressState(location.search);
  return [...openWindows().keys()].find((name) => !windows.has(name)) ?? null;
}

function replaceAddress(): void {
  const address = shownAddress();
  if (address !== location.search) {
    history.replaceState({ layers: visit.layers }, '', address);
  }
}

type Visit = { isClosing: boolean; isReading: boolean; layers: ReadonlyArray<string> };
