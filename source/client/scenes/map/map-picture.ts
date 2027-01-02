import type { Camera, ScreenSize } from '#source/client/scenes/camera/camera';
import type { MapPin } from '#source/client/scenes/map/map-pins';
import type { ShownRoute } from '#source/client/scenes/map/map-routes';
import type { PlaceGroup, ShownPlaces, TravelLeg } from '#source/client/scenes/map/map-types';
import type { MapScale, MapWord } from '#source/client/scenes/map/map-words';
import { placedOn } from '#source/client/scenes/map/map-camera';
import { chosenPersonId, chosenPlaceId } from '#source/client/scenes/map/map-choice';
import { groupPlaces } from '#source/client/scenes/map/map-groups';
import { personPlaces, travelLegs, travelStops } from '#source/client/scenes/map/map-people';
import { placedPins } from '#source/client/scenes/map/map-pins';
import { mapRoutes, shownRoutes } from '#source/client/scenes/map/map-routes';
import { nameRoom } from '#source/client/scenes/map/map-stage';
import { mapScale, mapWords } from '#source/client/scenes/map/map-words';

const LONGEST_NUMBER_LIST = 3;
const LONE_STOP_DIAMETER = 28;

export function mapPicture({ camera, legs, places, routeProgress, size }: MapLook): MapPicture {
  const placed = placedOn(camera, size);
  const personId = chosenPersonId();
  const litPlaceId = chosenPlaceId();
  const stops = personId == null ? new Map<string, StopNumbers>() : stopsOf(personId);
  const groups =
    personId == null
      ? groupPlaces(places, placed)
      : groupPlaces(personPlaces(personId), placed).map((group) => withStops(group, stops));
  const routes = mapRoutes(personId == null ? legs : travelLegs(personId), groups);
  const progress = personId == null ? null : routeProgress;
  const pins = placedPins(groups, { ...nameRoom(), litPlaceId, width: size.width });
  const zoom = size.width / camera.width;
  return {
    land: { x: size.width / 2 - camera.x * zoom, y: size.height / 2 - camera.y * zoom, zoom },
    pins: pins
      .map((pin) => Object.assign(pin, { count: pinCount(pin.group, stops) }))
      .toSorted((one, other) => one.group.key.localeCompare(other.group.key)),
    routes: shownRoutes(routes, { litPlaceId, progress }),
    scale: mapScale(camera, size),
    words: mapWords({ groups, placed, size, zoom }),
  };
}

function numbersAt(
  placeIds: ReadonlyArray<string>,
  stops: ReadonlyMap<string, StopNumbers>,
): StopNumbers {
  return placeIds
    .flatMap((placeId) => stops.get(placeId) ?? [])
    .toSorted((one, other) => one - other);
}

function pinCount(
  { personIds, placeIds }: PlaceGroup,
  stops: ReadonlyMap<string, StopNumbers>,
): string {
  const numbers = numbersAt(placeIds, stops);
  const [first] = numbers;
  if (first == null) {
    return String(personIds.size);
  }
  return numbers.length > LONGEST_NUMBER_LIST ? `${String(first)}…` : numbers.join('·');
}

function stopsOf(personId: string): ReadonlyMap<string, StopNumbers> {
  const stops = new Map<string, number[]>();
  for (const [index, { placeId }] of travelStops(personId).entries()) {
    const numbers = stops.get(placeId) ?? [];
    numbers.push(index + 1);
    stops.set(placeId, numbers);
  }
  return stops;
}

function withStops(group: PlaceGroup, stops: ReadonlyMap<string, StopNumbers>): PlaceGroup {
  const { length: count } = numbersAt(group.placeIds, stops);
  return { ...group, diameter: count > 1 ? 16 + Math.min(4, count) * 11 : LONE_STOP_DIAMETER };
}

export type CountedPin = MapPin & PinCount;

type LandPlace = { x: number; y: number; zoom: number };

type MapLook = {
  camera: Camera;
  legs: ReadonlyArray<TravelLeg>;
  places: ShownPlaces;
  routeProgress: number;
  size: ScreenSize;
};

export type MapPicture = {
  land: LandPlace;
  pins: ReadonlyArray<CountedPin>;
  routes: ReadonlyArray<ShownRoute>;
  scale: MapScale | null;
  words: ReadonlyArray<MapWord>;
};

type PinCount = { count: string };

type StopNumbers = ReadonlyArray<number>;
