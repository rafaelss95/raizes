import type { ShownPlaces, TravelLeg } from '#source/client/scenes/map/map-types';
import { Store } from '#source/client/app/store';
import { shownLegs, shownPlaces } from '#source/client/scenes/map/map-people';

const emptyPlaces: ShownPlaces = new Map();
export const mapContent = new Store<MapContent | null>(null);

export function currentPlaces(): ShownPlaces {
  return mapContent.current()?.places ?? emptyPlaces;
}

export function forgetMapContent(): void {
  mapContent.change(null);
}

export function refreshMapContent(): void {
  mapContent.change({ legs: shownLegs(), places: shownPlaces() });
}

export type MapContent = { legs: ReadonlyArray<TravelLeg>; places: ShownPlaces };
