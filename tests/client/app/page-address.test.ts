import { beforeEach, expect, test } from 'vitest';
import type { AddressState } from '#source/client/app/page-address';
import { StorageKey } from '#source/client/app/browser-storage';
import {
  addressOf,
  addressState,
  personAddress,
  shownPersonId,
} from '#source/client/app/page-address';
import { loadStartPerson } from '#source/client/app/start-person';
import { MapEra, MapSheetKind, Reach, viewState, ViewId } from '#source/client/app/view-state';
import { usualLevels } from '#source/client/controls/confirmation-filter';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { firmestFirst } from '#source/client/family/path-level';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { sampleFamily } from '#tests/support/sample-family';
import { sceneFamily } from '#tests/support/scene-family';

const allBranches = ['lago', 'bosque'];
const defaults: AddressState = {
  branches: allBranches,
  confirmations: usualLevels,
  hasDetails: false,
  legendFilter: null,
  mapEra: MapEra.ALL,
  mapSheet: null,
  personId: null,
  reach: Reach.DIRECT,
  rootId: 'child',
  view: ViewId.CANOPY,
  windows: new Map(),
};

function openAddress(stored: Readonly<Record<string, string>> = {}): void {
  showControlsPage({ stored });
  showAddress('');
  loadStartPerson('localhost');
}

beforeEach(() => {
  setFamily(sampleFamily);
  openAddress();
  Object.assign(viewState, {
    focusedId: null,
    rootId: 'child',
    selectedId: null,
    view: ViewId.CANOPY,
  });
});

test('writes only the view when everything else is the default', () => {
  expect(addressOf(defaults)).toBe('?view=canopy');
});

test.each<ChangedAddress>([
  { changes: { view: ViewId.FAN }, search: '?view=fan' },
  { changes: { personId: 'aunt' }, search: '?view=canopy&person=aunt' },
  { changes: { rootId: 'father' }, search: '?view=canopy&start=father' },
  { changes: { reach: Reach.GREAT_UNCLES }, search: '?view=canopy&reach=greatUncles' },
  { changes: { branches: ['lago'] }, search: '?view=canopy&branches=lago' },
  {
    changes: { confirmations: [LinkLevel.PROBABLE] },
    search: '?view=canopy&confirmation=probable',
  },
  {
    changes: { confirmations: firmestFirst },
    search: '?view=canopy&confirmation=document,family,very-probable,probable',
  },
  { changes: { hasDetails: true }, search: '?view=canopy&details' },
  { changes: { legendFilter: 'family' }, search: '?view=canopy&legend=family' },
])('writes and reads $search', ({ changes, search }) => {
  const state = { ...defaults, ...changes };
  expect(addressOf(state)).toBe(search);
  expect(addressState(search)).toStrictEqual(state);
});

test.each<ChangedAddress>([
  { changes: { mapEra: MapEra.OLDEST }, search: '?view=map&era=until-1800' },
  {
    changes: { mapSheet: { id: 'harbor', kind: MapSheetKind.PLACE } },
    search: '?view=map&place=harbor',
  },
  { changes: { mapSheet: { id: '', kind: MapSheetKind.PLACES } }, search: '?view=map&places' },
  { changes: { mapSheet: { id: '', kind: MapSheetKind.OFF_MAP } }, search: '?view=map&off-map' },
  {
    changes: { mapSheet: { id: 'aunt', kind: MapSheetKind.ROUTE } },
    search: '?view=map&route=aunt',
  },
])('writes and reads $search of the map', ({ changes, search }) => {
  setFamily(sceneFamily);
  const state = { ...defaults, view: ViewId.MAP, ...changes };
  expect(addressOf(state)).toBe(search);
  expect(addressState(search)).toStrictEqual(state);
  expect(addressOf({ ...state, view: ViewId.FAN })).toBe('?view=fan');
});

test.each([
  { personId: null, search: '?tree-3d' },
  { personId: 'aunt', search: '?tree-3d=aunt' },
  { personId: null, search: '?view=fan&tree-3d=stranger' },
  { personId: 'aunt', search: '?view=3d&person=aunt' },
])('opens the 3D tree for $search', ({ personId, search }) => {
  expect(addressState(search)).toStrictEqual({ ...defaults, personId, view: ViewId.TREE_3D });
});

test('keeps every value in a round trip', () => {
  const state: AddressState = {
    branches: ['bosque'],
    confirmations: [LinkLevel.DOCUMENT],
    hasDetails: true,
    legendFilter: 'deceased',
    mapEra: MapEra.ALL,
    mapSheet: null,
    personId: 'grandmother',
    reach: Reach.COMPLETE,
    rootId: 'mother',
    view: ViewId.GENERATIONS,
    windows: new Map(),
  };
  expect(addressState(addressOf(state))).toStrictEqual(state);
});

test('escapes what an address does not accept', () => {
  expect(addressOf({ ...defaults, personId: 'a&b c' })).toBe('?view=canopy&person=a%26b%20c');
});

test.each([
  '?view=spiral',
  '?era=until-1800',
  '?places',
  '?person=stranger',
  '?start=stranger',
  '?reach=everyone',
  '?branches=unknown',
  '?branches=',
  '?legend=indexed',
  '?confirmation=certain',
  '?legend=red',
  '?other=value',
  '',
])('ignores the unknown value of "%s"', (search) => {
  expect(addressState(search)).toStrictEqual(defaults);
});

test.each([
  '?view=map&era=yesterday',
  '?view=map&place=nowhere',
  '?view=map&place=constructor',
  '?view=map&places=2',
  '?view=map&route=stranger',
])('ignores the unknown value of "%s" on the map', (search) => {
  expect(addressState(search)).toStrictEqual({ ...defaults, view: ViewId.MAP });
});

test('keeps the known branches, in the order of the family', () => {
  expect(addressState('?branches=unknown,lago').branches).toStrictEqual(['lago']);
  expect(addressState('?branches=bosque,lago').branches).toStrictEqual(allBranches);
});

test('starts from the view and the person of the last visit', () => {
  openAddress({ [StorageKey.START_PERSON]: 'mother', [StorageKey.VIEW]: 'lines' });
  expect(addressState('')).toStrictEqual({ ...defaults, rootId: 'mother', view: ViewId.LINES });
  expect(addressState('?view=family&start=father')).toStrictEqual({
    ...defaults,
    rootId: 'father',
    view: ViewId.FAMILY,
  });
});

test('writes the first person of the family when the last visit began on another', () => {
  openAddress({ [StorageKey.START_PERSON]: 'mother' });
  expect(addressOf(defaults)).toBe('?view=canopy&start=child');
  expect(addressState(addressOf(defaults)).rootId).toBe('child');
});

test('writes the whole address of a person', () => {
  expect(personAddress('aunt')).toBe('https://tree.example.test/?person=aunt');
});

test('shows the selected person before the one in focus', () => {
  viewState.focusedId = 'father';
  expect(shownPersonId()).toBeNull();
  viewState.view = ViewId.FAMILY;
  expect(shownPersonId()).toBe('father');
  viewState.selectedId = 'aunt';
  expect(shownPersonId()).toBe('aunt');
});

test('has no person to show when the focus is on the start person', () => {
  viewState.focusedId = 'child';
  viewState.view = ViewId.FAMILY;
  expect(shownPersonId()).toBeNull();
});

test('reads the filter of the indexed records when someone has one', () => {
  const people = sampleFamily.people.map((person) =>
    Object.assign(structuredClone(person), { proof: Proof.INDEXED }),
  );
  setFamily({ ...sampleFamily, people });
  expect(addressState('?legend=indexed').legendFilter).toBe('indexed');
});

type ChangedAddress = { changes: Partial<AddressState>; search: string };
