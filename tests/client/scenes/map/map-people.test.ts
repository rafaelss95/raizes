import { beforeEach, expect, test } from 'vitest';
import { MapEra, viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { FamilySide, LifeFact } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import {
  peopleWithoutDate,
  peopleWithoutPlace,
  personPlaces,
  shownLegs,
  shownPlaces,
  sideColor,
  sideOf,
  travelLegs,
  travelStops,
} from '#source/client/scenes/map/map-people';
import { mapFamily } from '#tests/support/map-family';

beforeEach(() => {
  setFamily(mapFamily);
  Object.assign(viewState, {
    branches: ['lago', 'bosque'],
    confirmations: [],
    mapEras: null,
    rootId: 'child',
  });
});

test('gathers the people of each place', () => {
  const places = [...shownPlaces()].map(([placeId, { isProbable, visits }]) => ({
    isProbable,
    people: [...visits.keys()],
    placeId,
  }));
  expect(places).toStrictEqual([
    { isProbable: false, people: ['child', 'grandfather'], placeId: 'harbor' },
    { isProbable: false, people: ['father', 'grandfather', 'grandmother'], placeId: 'valley' },
    { isProbable: true, people: ['grandfather'], placeId: 'island' },
    { isProbable: false, people: ['grandmother'], placeId: 'shore' },
  ]);
  expect([...personPlaces('father').keys()]).toStrictEqual(['valley']);
});

test.each([
  { era: MapEra.OLDEST, places: [] },
  { era: MapEra.NINETEENTH_CENTURY, places: [] },
  { era: MapEra.EARLY_CENTURY, places: ['island'] },
  { era: MapEra.RECENT, places: ['harbor', 'valley'] },
])('shows only the places of the era $era', ({ era, places }) => {
  viewState.mapEras = [era];
  expect([...shownPlaces().keys()]).toStrictEqual(places);
});

test('follows the moves between cities, and none from a place without a city', () => {
  expect(travelLegs('grandfather')).toStrictEqual([
    { from: 'island', isProbable: true, personId: 'grandfather', to: 'harbor', year: 1955 },
    { from: 'harbor', isProbable: true, personId: 'grandfather', to: 'valley', year: 1970 },
    { from: 'valley', isProbable: true, personId: 'grandfather', to: 'harbor', year: 1999 },
  ]);
  expect(travelLegs('grandmother')).toStrictEqual([]);
  expect(shownLegs()).toHaveLength(3);
  viewState.mapEras = [MapEra.EARLY_CENTURY];
  expect(shownLegs()).toStrictEqual([]);
});

test('draws no move of a person with two places of birth', () => {
  const people = mapFamily.people.map((person) => ({
    ...person,
    places: ['Ilha, Brasil', 'Porto, Brasil'].map((place) => ({
      fact: LifeFact.BIRTH,
      label: 'Nascimento',
      place,
    })),
  }));
  setFamily({ ...mapFamily, people });
  expect(travelLegs('grandfather')).toStrictEqual([]);
});

test('numbers the stops of a person', () => {
  expect(travelStops('grandfather').map(({ placeId }) => placeId)).toStrictEqual([
    'island',
    'harbor',
    'valley',
    'harbor',
  ]);
});

test('lists who is out of the map, also by branch and by era', () => {
  const unknownIds = ['aunt', 'companion', 'half', 'mother', 'stepmother'];
  expect(peopleWithoutPlace().toSorted()).toStrictEqual(unknownIds);
  expect(peopleWithoutDate()).toStrictEqual([]);
  viewState.branches = ['lago'];
  expect(peopleWithoutPlace()).not.toContain('aunt');
  viewState.mapEras = [MapEra.RECENT];
  expect(peopleWithoutDate()).toStrictEqual(['child', 'grandmother']);
});

test('gathers only the people of the chosen confirmation', () => {
  viewState.confirmations = [LinkLevel.FAMILY];
  const visits = [...shownPlaces().values()].map((place) => place.visits);
  const shown = mapFamily.people.filter(({ id }) => visits.some((people) => people.has(id)));
  expect(shown.map(({ id }) => id).toSorted()).toStrictEqual([
    'father',
    'grandfather',
    'grandmother',
  ]);
});

test('tells a guest nothing about the living', () => {
  setFamily({ ...mapFamily, isGuest: true });
  expect(peopleWithoutPlace()).toStrictEqual([]);
});

test('colors a place by the side of its people', () => {
  expect(sideOf(['father', 'grandfather'])).toBe(FamilySide.FATHER);
  expect(sideOf(['father', 'mother'])).toBeNull();
  expect(sideOf([])).toBeNull();
  const colors = [FamilySide.FATHER, FamilySide.MOTHER, null].map((side) => sideColor(side));
  expect(colors).toStrictEqual(['--father-side', '--mother-side', '--neutral']);
});
