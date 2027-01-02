import type { WindowName } from '#source/client/app/open-windows';
import { openWindows, watchWindows } from '#source/client/app/open-windows';
import { addressState, shownAddress, shownPersonId } from '#source/client/app/page-address';
import { viewState } from '#source/client/app/view-state';

enum VisitStep {
  CLOSING = 'closing',
  READING = 'reading',
  SETTLED = 'settled',
}

const PERSON_LAYER = 'person';
const visit: Visit = { layers: [], step: VisitStep.SETTLED };

export function readAddress(readState: () => void): void {
  visit.step = VisitStep.READING;
  readState();
  visit.step = VisitStep.SETTLED;
  replaceAddress();
}

export function startAddress(readState: () => void): void {
  visit.layers = layersIn(history.state);
  watchWindows(updateAddress);
  addEventListener('popstate', ({ state }) => {
    visit.layers = layersIn(state);
    const isClosing = visit.step === VisitStep.CLOSING;
    if (isClosing) {
      visit.step = VisitStep.SETTLED;
      updateAddress();
      return;
    }
    visit.step = VisitStep.READING;
    readState();
    visit.step = VisitStep.SETTLED;
    if (newWindows().length === 0) {
      replaceAddress();
    } else {
      updateAddress();
    }
  });
}

export function updateAddress(): void {
  const isSettled = visit.step === VisitStep.SETTLED;
  if (!isSettled) {
    return;
  }
  const lastOpen = visit.layers.findLastIndex((layer) => isLayerOpen(layer));
  const closedCount = visit.layers.length - 1 - lastOpen;
  const windows = newWindows();
  if (closedCount > 0) {
    visit.step = VisitStep.CLOSING;
    history.go(-closedCount);
    return;
  }
  if (viewState.view !== addressState(location.search).view) {
    addView(windows);
  }
  if (windows.length > 0) {
    addWindows(windows);
  } else if (isNewPerson()) {
    addLayer(PERSON_LAYER, shownAddress());
  } else {
    replaceAddress();
  }
}

function addLayer(layer: string, address: string): void {
  visit.layers = [...visit.layers, layer];
  history.pushState({ layers: visit.layers }, '', address);
}

function addView(names: ReadonlyArray<WindowName>): void {
  visit.layers = [];
  history.pushState({ layers: visit.layers }, '', addressWithout(names));
}

function addWindows(names: ReadonlyArray<WindowName>): void {
  for (const [index, name] of names.entries()) {
    addLayer(name, addressWithout(names.slice(index + 1)));
  }
}

function addressWithout(names: ReadonlyArray<WindowName>): string {
  const windows = [...openWindows()].filter(([opened]) => !names.includes(opened));
  return shownAddress(new Map(windows));
}

function isLayerOpen(layer: string): boolean {
  return layer === PERSON_LAYER
    ? shownPersonId() != null
    : new Set<string>(openWindows().keys()).has(layer);
}

function isNewPerson(): boolean {
  const personId = shownPersonId();
  return personId != null && personId !== addressState(location.search).personId;
}

function layersIn(state: unknown): ReadonlyArray<string> {
  return typeof state === 'object' &&
    state != null &&
    'layers' in state &&
    Array.isArray(state.layers)
    ? state.layers.map(String)
    : [];
}

function newWindows(): ReadonlyArray<WindowName> {
  const { windows } = addressState(location.search);
  return [...openWindows().keys()].filter((name) => !windows.has(name));
}

function replaceAddress(): void {
  const address = shownAddress();
  if (address !== location.search) {
    history.replaceState({ layers: visit.layers }, '', address);
  }
}

type Visit = { layers: ReadonlyArray<string>; step: VisitStep };
