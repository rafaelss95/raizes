import {
  addressOf,
  addressState,
  hasFamilyDetails,
  shownPersonId,
} from '#source/client/app/page-address';
import { viewState } from '#source/client/app/view-state';

const visit: Visit = { isClosing: false, isReading: false, openedCount: 0 };

export function readAddress(readState: () => void): void {
  visit.isReading = true;
  readState();
  visit.isReading = false;
  replaceAddress();
}

export function startAddress(readState: () => void): void {
  visit.openedCount = openedCountIn(history.state);
  addEventListener('popstate', ({ state }) => {
    visit.openedCount = openedCountIn(state);
    if (visit.isClosing) {
      visit.isClosing = false;
      updateAddress();
      return;
    }
    readAddress(readState);
  });
}

export function updateAddress(): void {
  if (visit.isReading || visit.isClosing) {
    return;
  }
  const personId = shownPersonId();
  if (personId === addressState(location.search).personId) {
    replaceAddress();
  } else if (personId != null) {
    visit.openedCount += 1;
    history.pushState({ openedCount: visit.openedCount }, '', currentAddress());
  } else if (visit.openedCount > 0) {
    visit.isClosing = true;
    history.go(-visit.openedCount);
  } else {
    replaceAddress();
  }
}

function currentAddress(): string {
  return addressOf({ ...viewState, hasDetails: hasFamilyDetails(), personId: shownPersonId() });
}

function openedCountIn(state: unknown): number {
  return typeof state === 'object' &&
    state != null &&
    'openedCount' in state &&
    typeof state.openedCount === 'number'
    ? state.openedCount
    : 0;
}

function replaceAddress(): void {
  const address = currentAddress();
  if (address !== location.search) {
    history.replaceState({ openedCount: visit.openedCount }, '', address);
  }
}

type Visit = { isClosing: boolean; isReading: boolean; openedCount: number };
