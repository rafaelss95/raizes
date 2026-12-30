import { beforeEach, expect, test } from 'vitest';
import type { Place } from '#source/client/family/family-types';
import type { ShownPlaces } from '#source/client/scenes/map/map-types';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import {
  groupPlaces,
  mapRegions,
  placeName,
  placeRegion,
} from '#source/client/scenes/map/map-groups';
import { sceneFamily } from '#tests/support/scene-family';

function city(name: string, latitude: number, changes: Partial<Place> = {}): Place {
  return { fromText: '', inText: '', name, position: [latitude, 0], ...changes };
}

const places = {
  alpha: city('Alfa', 0, { state: 'SP' }),
  beta: city('Beta', -0.1, { state: 'SP' }),
  delta: city('Delta', -0.2, { state: 'MG' }),
  far: city('Longe', 30, { insideOf: 'land' }),
  farther: city('Mais longe', 30.1, { insideOf: 'land' }),
  gamma: city('Gama', -0.3, { state: 'XX' }),
  land: city('Terra', 31, { area: 'land' }),
};

function shown(...placeIds: ReadonlyArray<string>): ShownPlaces {
  return new Map(
    placeIds.map((placeId, index) => [
      placeId,
      {
        isProbable: placeId === 'beta',
        visits: new Map(
          sceneFamily.people.slice(0, placeIds.length - index).map(({ id }) => [id, []]),
        ),
      },
    ]),
  );
}

function namesAt(zoom: number, ...placeIds: ReadonlyArray<string>): ReadonlyArray<unknown> {
  const groups = groupPlaces(shown(...placeIds), ({ x, y }) => ({ x: x * zoom, y: y * zoom }));
  return groups.map(({ names }) => names);
}

beforeEach(() => {
  setFamily({ ...sceneFamily, places });
  viewState.rootId = 'child';
});

test('joins the cities that would overlap on the screen, and only those', () => {
  expect(namesAt(1000, 'alpha', 'beta')).toStrictEqual([['Alfa'], ['Beta']]);
  expect(namesAt(1, 'alpha', 'beta')).toStrictEqual([['Alfa e Beta', 'Alfa e mais 1', 'Alfa +1']]);
});

test('names a group by its states or its country when it is large or abroad', () => {
  expect(namesAt(1, 'alpha', 'beta', 'delta')).toStrictEqual([['Alfa e mais 2', 'Alfa +2']]);
  expect(namesAt(1, 'alpha', 'beta', 'delta', 'gamma')).toStrictEqual([
    ['São Paulo, Minas Gerais e XX', 'Alfa e mais 3', 'Alfa +3'],
  ]);
  expect(namesAt(1, 'far', 'farther')).toStrictEqual([['Terra', 'Longe e mais 1', 'Longe +1']]);
});

test('counts each person once and stays probable only when every place is', () => {
  const [group] = groupPlaces(shown('alpha', 'beta'), () => ({ x: 0, y: 0 }));
  expect(group).toMatchObject({ isProbable: false, key: 'alpha,beta', x: 0, y: 0 });
  expect(group?.personIds.size).toBe(2);
  const [alone] = groupPlaces(shown('beta'), () => ({ x: 0, y: 0 }));
  expect(alone?.isProbable).toBe(true);
});

test('gathers the regions of the map', () => {
  expect(mapRegions(shown('alpha', 'far', 'beta', 'delta'))).toStrictEqual([
    { name: 'São Paulo e Minas Gerais', placeIds: ['alpha', 'beta', 'delta'] },
    { name: 'Terra', placeIds: ['far'] },
  ]);
});

test('names a place and its region', () => {
  expect([placeName('alpha'), placeName('land')]).toStrictEqual(['Alfa', 'Terra, sem cidade']);
  expect([placeRegion('gamma'), placeRegion('far'), placeRegion('land')]).toStrictEqual([
    'XX',
    'Terra',
    'Terra',
  ]);
});
