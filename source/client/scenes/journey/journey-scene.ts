import type { JourneyLines } from '#source/client/scenes/journey/journey-people';
import type {
  JourneyEnding,
  JourneyScene,
  PeopleByPlace,
} from '#source/client/scenes/journey/journey-types';
import { isViewer } from '#source/client/app/viewer';
import { isGuest } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import {
  hasOrigin,
  journeyLines,
  kilometersOfMove,
  levelOf,
  originPlaceId,
  peopleByPlace,
  sortedByLine,
} from '#source/client/scenes/journey/journey-people';
import {
  nearestKnownId,
  plannedStops,
  timedStops,
} from '#source/client/scenes/journey/journey-stops';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import {
  distanceEndingTitle,
  distanceText,
  journeyTexts,
  partialEndingSentence,
  partialEndingTitle,
  summarySentence,
  touchInvitation,
  unknownEndingSentence,
  unknownEndingTitle,
} from '#source/client/texts/journey-texts';
import { greatest } from '#source/domain/extremes';

const AREA_SLACK_IN_KILOMETERS = 300;
const ROUNDING_IN_KILOMETERS = 100;
const SHORTEST_TOLD_KILOMETERS = 200;
const START_IN_SECONDS = 0.9;
const KILOMETERS_PER_THOUSAND = 1000;

export function buildJourney(id: string): JourneyScene {
  const lines = journeyLines(id);
  const stops = timedStops(plannedStops(id, lines));
  const places = peopleByPlace(sortedByLine(lines, lines.knownIds));
  const joinedTo = joinedPlaces(places);
  const onMap = placesOnMap(places, joinedTo);
  const pullBackTime = stops.at(-1)?.endTime ?? START_IN_SECONDS;
  return {
    ending: journeyEnding(id, lines, onMap.size),
    id,
    isPlaceKnown: hasOrigin(id),
    joinedTo,
    onMap,
    places,
    pullBackTime,
    sides: lines.sides,
    stops,
    total: pullBackTime + 2.4,
  };
}

function distanceToRoot(lines: JourneyLines, id: string): number {
  const destinationId = lines.destinations.get(id);
  if (destinationId == null) {
    return 0;
  }
  const slack = placeOf(originPlaceId(id)).area == null ? 0 : AREA_SLACK_IN_KILOMETERS;
  const distance = Math.max(0, kilometersOfMove(id, destinationId) - slack);
  return distance + distanceToRoot(lines, destinationId);
}

function joinedPlaces(places: PeopleByPlace): ReadonlyMap<string, string> {
  const joined = new Map<string, string>();
  for (const placeId of places.keys()) {
    const city = [...places.keys()].find((other) => placeOf(other).insideOf === placeId);
    if (placeOf(placeId).area != null && city != null) {
      joined.set(placeId, city);
    }
  }
  return joined;
}

function journeyEnding(id: string, lines: JourneyLines, placeCount: number): JourneyEnding {
  const nearestId = nearestKnownId(lines);
  const who = isViewer(id) ? journeyTexts.you : firstName(id);
  if (nearestId == null) {
    return {
      sentence: unknownEndingSentence(),
      title: unknownEndingTitle(isViewer(id) ? null : who),
    };
  }
  if (!hasOrigin(id)) {
    return {
      sentence: isGuest() ? touchInvitation() : partialEndingSentence(who),
      title: partialEndingTitle(placeOf(originPlaceId(nearestId))),
    };
  }
  const generationCount = greatest(lines.knownIds.map((other) => levelOf(lines, other))) + 1;
  const farthest = greatest(lines.knownIds.map((other) => distanceToRoot(lines, other)));
  return {
    sentence: summarySentence(placeCount, generationCount),
    title: distanceEndingTitle(toldDistance(farthest), who),
  };
}

function placesOnMap(places: PeopleByPlace, joinedTo: ReadonlyMap<string, string>): PeopleByPlace {
  const onMap = new Map<string, ReadonlyArray<string>>();
  for (const [placeId, people] of places) {
    const target = joinedTo.get(placeId) ?? placeId;
    onMap.set(target, [onMap.get(target) ?? [], people].flat());
  }
  return onMap;
}

function toldDistance(kilometers: number): string | null {
  return kilometers < SHORTEST_TOLD_KILOMETERS
    ? null
    : distanceText(
        Math.floor(kilometers / ROUNDING_IN_KILOMETERS) * ROUNDING_IN_KILOMETERS,
        Math.floor(kilometers / KILOMETERS_PER_THOUSAND),
      );
}
