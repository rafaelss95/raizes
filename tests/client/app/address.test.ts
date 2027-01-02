import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FakeHistory } from '#tests/client/app/fakes/fake-history';
import { readAddress, startAddress, updateAddress } from '#source/client/app/address';
import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { addressState } from '#source/client/app/page-address';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { LifeState, anyTrait, TraitKind } from '#source/client/family/person-traits';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { sampleFamily } from '#tests/support/sample-family';
import { sceneFamily } from '#tests/support/scene-family';

const BACK_OVER_BOTH = -2;
const entryCounts = { oneOpened: 2, twoOpened: 3 };
const readState = vi.fn<() => void>();

function openAddress(search: string): FakeHistory {
  showControlsPage();
  const history = showAddress(search);
  startAddress(readState);
  return history;
}

function select(id: string | null): void {
  viewState.selectedId = id;
  updateAddress();
}

beforeEach(() => {
  setFamily(sampleFamily);
  readState.mockReset();
  Object.assign(viewState, {
    branches: ['lago', 'bosque'],
    focusedId: null,
    hasDetails: false,
    reach: Reach.DIRECT,
    rootId: 'child',
    selectedId: null,
    traits: anyTrait,
    view: ViewId.CANOPY,
  });
});

afterEach(() => {
  vi.runAllTimers();
});

test('adds an entry to the history when a person opens', () => {
  const history = openAddress('?view=canopy');
  select('father');
  expect(history.pushState).toHaveBeenCalledExactlyOnceWith(
    { layers: ['person'] },
    '',
    '?view=canopy&person=father',
  );
  select('mother');
  expect(history.state).toStrictEqual({ layers: ['person', 'person'] });
  expect(history.address.search).toBe('?view=canopy&person=mother');
});

test('goes back over every opened person when the panel closes', () => {
  const history = openAddress('?view=canopy');
  select('father');
  select('mother');
  select(null);
  expect(history.go).toHaveBeenCalledExactlyOnceWith(BACK_OVER_BOTH);
  select(null);
  expect(history.go).toHaveBeenCalledOnce();
  vi.runAllTimers();
  expect(history.address.search).toBe('?view=canopy');
  expect(readState).not.toHaveBeenCalled();
  select('aunt');
  expect(history.state).toStrictEqual({ layers: ['person'] });
});

test('writes the filters changed before the way back ends', () => {
  const history = openAddress('?view=canopy');
  select('father');
  viewState.reach = Reach.COMPLETE;
  select(null);
  vi.runAllTimers();
  expect(history.address.search).toBe('?view=canopy&reach=complete');
  expect(history).toHaveLength(entryCounts.oneOpened);
});

test('replaces the entry when only a filter changes', () => {
  const history = openAddress('?view=fan');
  viewState.view = ViewId.FAN;
  viewState.traits = { ...anyTrait, [TraitKind.LIVES]: [LifeState.DECEASED] };
  updateAddress();
  expect(history.address.search).toBe('?view=fan&life=deceased');
  updateAddress();
  expect(history.replaceState).toHaveBeenCalledOnce();
  expect(history.pushState).not.toHaveBeenCalled();
});

test('goes back to the mode before the last one', () => {
  const history = openAddress('?view=canopy');
  readState.mockImplementation(() => {
    viewState.view = addressState(history.address.search).view;
  });
  select('father');
  viewState.view = ViewId.FAN;
  select(null);
  vi.runAllTimers();
  viewState.view = ViewId.MAP;
  updateAddress();
  expect(history.address.search).toBe('?view=map');
  history.go(-1);
  vi.runAllTimers();
  expect(viewState.view).toBe(ViewId.FAN);
  history.go(-1);
  vi.runAllTimers();
  expect(viewState.view).toBe(ViewId.CANOPY);
});

test('keeps a window over the mode that opened it', () => {
  const history = openAddress('?view=canopy');
  viewState.view = ViewId.FAN;
  openedWindow(WindowName.PEOPLE);
  updateAddress();
  expect(history.pushState).toHaveBeenNthCalledWith(1, { layers: [] }, '', '?view=fan');
  expect(history.pushState).toHaveBeenLastCalledWith(
    { layers: [WindowName.PEOPLE] },
    '',
    '?view=fan&people',
  );
  closedWindow(WindowName.PEOPLE);
});

test('replaces the entry when a visit that began on a person closes it', () => {
  const history = openAddress('?view=canopy&person=father');
  viewState.selectedId = 'father';
  updateAddress();
  select(null);
  expect(history.go).not.toHaveBeenCalled();
  expect(history.address.search).toBe('?view=canopy');
});

test('leaves the history as it is while it reads the address', () => {
  const history = openAddress('?view=canopy&person=father');
  readAddress(() => {
    select('father');
    select('mother');
    select(null);
    select('father');
    expect(history.replaceState).not.toHaveBeenCalled();
  });
  expect(history.pushState).not.toHaveBeenCalled();
  expect(history.go).not.toHaveBeenCalled();
  expect(history.replaceState).not.toHaveBeenCalled();
});

test('corrects an address with unknown values after the reading', () => {
  const history = openAddress('?view=canopy&person=stranger');
  readAddress(readState);
  expect(history.address.search).toBe('?view=canopy');
  expect(history).toHaveLength(1);
});

test('reads the address again on the back button of the browser', () => {
  const history = openAddress('?view=canopy');
  select('father');
  select('mother');
  readState.mockImplementation(() => {
    viewState.selectedId = addressState(history.address.search).personId;
  });
  history.go(-1);
  vi.runAllTimers();
  expect(viewState.selectedId).toBe('father');
  expect(history).toHaveLength(entryCounts.twoOpened);
  select(null);
  expect(history.go).toHaveBeenLastCalledWith(-1);
});

test('adds an entry for a person who opens before the way back ends', () => {
  const history = openAddress('?view=canopy');
  select('father');
  select(null);
  select('mother');
  vi.runAllTimers();
  expect(history.address.search).toBe('?view=canopy&person=mother');
  expect(history.state).toStrictEqual({ layers: ['person'] });
  expect(history).toHaveLength(entryCounts.oneOpened);
});

test('goes back when a window closes and keeps the person below it', () => {
  const history = openAddress('?view=canopy');
  select('father');
  openedWindow(WindowName.KINSHIP, 'child,father');
  expect(history.address.search).toBe('?view=canopy&person=father&kinship=child,father');
  openedWindow(WindowName.KINSHIP, 'child,aunt');
  expect(history.address.search).toBe('?view=canopy&person=father&kinship=child,aunt');
  expect(history).toHaveLength(entryCounts.twoOpened);
  closedWindow(WindowName.KINSHIP);
  vi.runAllTimers();
  expect(history.address.search).toBe('?view=canopy&person=father');
  expect(history.state).toStrictEqual({ layers: ['person'] });
});

test('leaves a list and the document opened from it in one step', () => {
  setFamily(sceneFamily);
  const history = openAddress('?view=canopy');
  openedWindow(WindowName.ARCHIVE);
  openedWindow(WindowName.DOCUMENT, 'book');
  closedWindow(WindowName.ARCHIVE);
  closedWindow(WindowName.DOCUMENT);
  expect(history.go).toHaveBeenCalledExactlyOnceWith(BACK_OVER_BOTH);
  vi.runAllTimers();
  expect(history.address.search).toBe('?view=canopy');
});

test('takes out a window of the address that a visit began on', () => {
  const history = openAddress('?view=canopy&timeline');
  readAddress(() => openedWindow(WindowName.TIMELINE));
  closedWindow(WindowName.TIMELINE);
  expect(history.go).not.toHaveBeenCalled();
  expect(history.address.search).toBe('?view=canopy');
});

test('keeps in the address a window that stays open after the way back', () => {
  const history = openAddress('?view=canopy');
  openedWindow(WindowName.SUGGESTION, 'aunt');
  history.go(-1);
  vi.runAllTimers();
  expect(readState).toHaveBeenCalledOnce();
  expect(history.address.search).toBe('?view=canopy&suggestion=aunt');
  closedWindow(WindowName.SUGGESTION);
  vi.runAllTimers();
  expect(history.address.search).toBe('?view=canopy');
});

test('adds one entry for each window opened before the way back ends', () => {
  const history = openAddress('?view=canopy');
  select('father');
  select(null);
  openedWindow(WindowName.FILTERS);
  openedWindow(WindowName.SEARCH);
  vi.runAllTimers();
  expect(history.address.search).toBe('?view=canopy&filters&search');
  expect(history.state).toStrictEqual({ layers: ['filters', 'search'] });
  closedWindow(WindowName.SEARCH);
  vi.runAllTimers();
  expect(history.address.search).toBe('?view=canopy&filters');
  expect(history.state).toStrictEqual({ layers: ['filters'] });
});
