import type { Point } from '#source/client/motion/curves';
import type { PlaceGroup, ShownPlaces } from '#source/client/scenes/map/map-types';
import { family } from '#source/client/family/family-store';
import { placeOf, placePoint } from '#source/client/scenes/journey/map-geometry';
import { sideOf } from '#source/client/scenes/map/map-people';
import { mapCopy, stateNames } from '#source/client/texts/map-texts';

const CLOSEST_PINS_IN_PIXELS = 38;
const REGION_REACH_IN_DEGREES = 4.5;

export function groupPlaces(
  places: ShownPlaces,
  placed: (point: Point) => Point,
): ReadonlyArray<PlaceGroup> {
  const spots = [...places].map(([placeId, { visits }]): Spot => {
    const { x, y } = placed(placePoint(placeId));
    const personIds = new Set(visits.keys());
    return { personIds, placeIds: [placeId], weight: visits.size, x, y };
  });
  return joinedSpots(spots, areOverlapping)
    .map((spot) => groupOf(spot, places))
    .toSorted((one, other) => other.personIds.size - one.personIds.size);
}

export function mapRegions(places: ShownPlaces): ReadonlyArray<MapRegion> {
  const spots = [...places].map(([placeId, { visits }]): Spot => {
    const { x, y } = placePoint(placeId);
    const personIds = new Set(visits.keys());
    return { personIds, placeIds: [placeId], weight: 1, x, y };
  });
  return joinedSpots(spots, areInSameRegion)
    .toSorted((one, other) => other.personIds.size - one.personIds.size)
    .map((spot) => {
      const placeIds = fullestFirst(spot.placeIds, places);
      return { name: regionName(placeIds), placeIds };
    });
}

export function placeName(placeId: string): string {
  const { area, name } = placeOf(placeId);
  return area == null ? name : mapCopy.areaWithoutCity(name);
}

export function placeRegion(placeId: string): string {
  const { insideOf, name, state } = placeOf(placeId);
  if (state != null) {
    return stateNames.get(state) ?? state;
  }
  return insideOf == null ? name : (family().places[insideOf]?.name ?? name);
}

function areInSameRegion({ placeIds }: Spot, other: Spot): boolean {
  return placeIds.some((placeId) => {
    const point = placePoint(placeId);
    return other.placeIds.some(
      (otherId) => distanceBetween(point, placePoint(otherId)) < REGION_REACH_IN_DEGREES,
    );
  });
}

function areOverlapping(one: Spot, other: Spot): boolean {
  const reach = (pinDiameter(one.personIds.size) + pinDiameter(other.personIds.size)) / 2 + 4;
  return distanceBetween(one, other) < Math.max(CLOSEST_PINS_IN_PIXELS, reach);
}

function distanceBetween(one: Point, other: Point): number {
  return Math.hypot(one.x - other.x, one.y - other.y);
}

function fullestFirst(placeIds: ReadonlyArray<string>, places: ShownPlaces): ReadonlyArray<string> {
  const countAt = (placeId: string): number => places.get(placeId)?.visits.size ?? 0;
  return placeIds.toSorted(
    (one, other) => countAt(other) - countAt(one) || one.localeCompare(other),
  );
}

function groupNames(placeIds: ReadonlyArray<string>): ReadonlyArray<string> {
  const [first = '', second = ''] = placeIds;
  if (placeIds.length === 1) {
    return [placeName(first)];
  }
  const { name } = placeOf(first);
  const short = [
    mapCopy.andMore(name, placeIds.length - 1),
    mapCopy.plusMore(name, placeIds.length - 1),
  ];
  const regions = new Set(placeIds.map((placeId) => placeRegion(placeId)));
  const isForeign = placeIds.every((placeId) => placeOf(placeId).state == null);
  if ((isForeign && regions.size === 1) || (placeIds.length > 3 && regions.size > 1)) {
    return [regionName(placeIds), short].flat();
  }
  return placeIds.length === 2
    ? [mapCopy.joined([name, placeOf(second).name]), short].flat()
    : short;
}

function groupOf({ personIds, placeIds, x, y }: Spot, places: ShownPlaces): PlaceGroup {
  const sorted = fullestFirst(placeIds, places);
  return {
    diameter: pinDiameter(personIds.size),
    isProbable: placeIds.every((placeId) => places.get(placeId)?.isProbable === true),
    key: sorted.join(','),
    names: groupNames(sorted),
    personIds,
    placeIds: sorted,
    side: sideOf(personIds),
    x,
    y,
  };
}

function joinedPair(one: Spot, other: Spot): Spot {
  const weight = one.weight + other.weight;
  const personIds = new Set(one.personIds);
  for (const personId of other.personIds) {
    personIds.add(personId);
  }
  return {
    personIds,
    placeIds: [one.placeIds, other.placeIds].flat(),
    weight,
    x: (one.x * one.weight + other.x * other.weight) / weight,
    y: (one.y * one.weight + other.y * other.weight) / weight,
  };
}

function joinedSpots(spots: ReadonlyArray<Spot>, isJoined: SpotCheck): ReadonlyArray<Spot> {
  const pending = [...spots];
  const joined: Spot[] = [];
  for (let spot = pending.shift(); spot != null; spot = pending.shift()) {
    const current = spot;
    const isNear = (other: Spot): boolean => isJoined(current, other);
    const waitingIndex = pending.findIndex((other) => isNear(other));
    const doneIndex = joined.findIndex((other) => isNear(other));
    const [neighbor] =
      waitingIndex === -1
        ? joined.splice(doneIndex, doneIndex === -1 ? 0 : 1)
        : pending.splice(waitingIndex, 1);
    if (neighbor == null) {
      joined.push(current);
    } else {
      pending.push(joinedPair(current, neighbor));
    }
  }
  return joined;
}

function pinDiameter(count: number): number {
  return Math.round(22 + Math.min(26, Math.sqrt(count) * 5.2));
}

function regionName(placeIds: ReadonlyArray<string>): string {
  return mapCopy.joined([...new Set(placeIds.map((placeId) => placeRegion(placeId)))]);
}

export type MapRegion = { name: string; placeIds: ReadonlyArray<string> };

type Spot = Point & WeightedPlaces;

type SpotCheck = (one: Spot, other: Spot) => boolean;

type WeightedPlaces = {
  personIds: ReadonlySet<string>;
  placeIds: ReadonlyArray<string>;
  weight: number;
};
