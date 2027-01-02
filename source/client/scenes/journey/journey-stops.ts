import type { JourneyLines } from '#source/client/scenes/journey/journey-people';
import type { JourneyStop, PlannedStop } from '#source/client/scenes/journey/journey-types';
import { isViewer } from '#source/client/app/viewer';
import { OriginKind } from '#source/client/family/family-types';
import { firstName } from '#source/client/family/names';
import { meetingStop } from '#source/client/scenes/journey/journey-meeting';
import {
  isAlive,
  kilometersOfMove,
  levelOf,
  originOf,
  originPlaceId,
  peopleByPlace,
  sortedByLine,
} from '#source/client/scenes/journey/journey-people';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import {
  birthplaceSentence,
  homeSentence,
  originText,
  OriginVerb,
  viewerHomeSentence,
} from '#source/client/texts/journey-texts';
import { greatest } from '#source/domain/extremes';

const LONG_MOVE_IN_KILOMETERS = 300;
const START_IN_SECONDS = 0.9;

export function nearestKnownId(lines: JourneyLines): string | null {
  const [nearest] = lines.knownIds.toSorted(
    (one, other) => levelOf(lines, one) - levelOf(lines, other),
  );
  return nearest ?? null;
}

export function plannedStops(id: string, lines: JourneyLines): ReadonlyArray<PlannedStop> {
  const moves = moveStops(id, lines);
  const stops = moves.length === 0 ? singlePlaceStops(lines) : moves;
  const meeting = meetingStop(id);
  const last = stops.at(-1);
  if (meeting == null) {
    return stops;
  }
  if (last?.destinationId !== id) {
    return [...stops, meeting];
  }
  const arrival = {
    ...last,
    isAlreadyThere: meeting.placeId != null && meeting.placeId === last.placeId,
    sentence: arrivalSentence(id, id),
  };
  return [...stops.slice(0, -1), meeting, arrival];
}

export function timedStops(stops: ReadonlyArray<PlannedStop>): ReadonlyArray<JourneyStop> {
  const timed: JourneyStop[] = [];
  for (const stop of stops) {
    const startTime = timed.at(-1)?.endTime ?? START_IN_SECONDS;
    timed.push({ ...stop, ...stopTimes(stop, startTime, timed.length === 0), startTime });
  }
  return timed;
}

function arrivalSentence(personId: string, rootId: string): string {
  const { kind = null, placeId, sentence, year } = originOf(personId);
  const { fromText, inText } = placeOf(placeId);
  const name = firstName(personId);
  if (sentence != null) {
    return sentence;
  }
  switch (kind) {
    case OriginKind.BIRTHPLACE:
      return birthplaceSentence(name, inText, year ?? null);
    case OriginKind.HOME:
      return personId === rootId && isViewer(rootId)
        ? viewerHomeSentence(inText)
        : homeSentence(name, inText);
    case null:
      return `${originText([name], isAlive(personId) ? OriginVerb.IS : OriginVerb.WAS, fromText)}.`;
  }
}

function moveStops(id: string, lines: JourneyLines): ReadonlyArray<PlannedStop> {
  const destinationIds = sortedByLine(lines, [...new Set(lines.destinations.values())]);
  return destinationIds.flatMap((destinationId) => {
    const placeId = originPlaceId(destinationId);
    const arriving = [...lines.destinations].flatMap(([personId, personDestinationId]) =>
      personDestinationId === destinationId && originPlaceId(personId) !== placeId
        ? [personId]
        : [],
    );
    const sourceIds = sortedByLine(lines, arriving);
    const origins = originSentences(sourceIds, destinationId);
    return sourceIds.length === 0
      ? []
      : [
          {
            destinationId,
            isAlreadyThere: false,
            meeting: null,
            placeId,
            sentence: `${origins} ${arrivalSentence(destinationId, id)}`,
            sourceIds,
            title: placeOf(placeId).name,
          },
        ];
  });
}

function originSentences(ids: ReadonlyArray<string>, destinationId: string | null): string {
  const sentences = [...peopleByPlace(ids)].map(([placeId, personIds]) => {
    const names = personIds.map((personId) => firstName(personId));
    const verb = originVerbOf(personIds, destinationId);
    return `${originText(names, verb, placeOf(placeId).fromText)}.`;
  });
  return sentences.join(' ');
}

function originVerbOf(ids: ReadonlyArray<string>, destinationId: string | null): OriginVerb {
  const [firstId] = ids;
  const isLongMove =
    firstId != null &&
    destinationId != null &&
    originOf(destinationId).kind !== OriginKind.HOME &&
    kilometersOfMove(firstId, destinationId) > LONG_MOVE_IN_KILOMETERS;
  if (isLongMove) {
    return OriginVerb.CAME;
  }
  return ids.some((id) => isAlive(id)) ? OriginVerb.IS : OriginVerb.WAS;
}

function singlePlaceStops(lines: JourneyLines): ReadonlyArray<PlannedStop> {
  const nearestId = nearestKnownId(lines);
  if (nearestId == null) {
    return [];
  }
  const placeId = originPlaceId(nearestId);
  const neighbors = lines.knownIds.filter((id) => originPlaceId(id) === placeId);
  const sourceIds = sortedByLine(lines, neighbors);
  return [
    {
      destinationId: null,
      isAlreadyThere: false,
      meeting: null,
      placeId,
      sentence: originSentences(sourceIds, null),
      sourceIds,
      title: placeOf(placeId).name,
    },
  ];
}

function stopTimes(stop: PlannedStop, startTime: number, isFirst: boolean): StopEnds {
  if (stop.meeting != null) {
    const departureTime = startTime + 1.9;
    const arrivalTime = departureTime + 1.4;
    return { arrivalTime, departureTime, endTime: arrivalTime + 3.4 };
  }
  if (stop.isAlreadyThere) {
    const arrivalTime = startTime + 0.3;
    return { arrivalTime, departureTime: startTime - 1, endTime: arrivalTime + 2.6 };
  }
  const departureTime = startTime + (isFirst ? 1.7 : 2);
  const arrivalTime = departureTime + travelSeconds(stop);
  return { arrivalTime, departureTime, endTime: arrivalTime + 2.1 };
}

function travelSeconds({ destinationId, sourceIds }: PlannedStop): number {
  if (destinationId == null) {
    return 0;
  }
  const farthest = greatest(sourceIds.map((id) => kilometersOfMove(id, destinationId)));
  return 1 + Math.min(2, farthest / 3200);
}

type StopEnds = { arrivalTime: number; departureTime: number; endTime: number };
