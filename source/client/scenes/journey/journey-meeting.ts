import type { Meeting } from '#source/client/family/family-types';
import type { MeetingSide, PlannedStop } from '#source/client/scenes/journey/journey-types';
import { isViewer } from '#source/client/app/viewer';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { ancestorDepths } from '#source/client/family/relatives';
import { hasOrigin, isAlive, originPlaceIds } from '#source/client/scenes/journey/journey-people';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import {
  familyOriginText,
  journeyTexts,
  meetingOriginsText,
  meetingPlaceText,
  meetingSentence,
  meetingTitle,
  originText,
  OriginVerb,
  ownMeetingTitle,
  unknownOriginText,
} from '#source/client/texts/journey-texts';
import { least } from '#source/domain/extremes';

export function meetingStop(id: string): PlannedStop | null {
  const { father, mother } = personOf(id);
  return isKnownPerson(father) && isKnownPerson(mother) ? parentsMeeting(id, father, mother) : null;
}

function parentsMeeting(id: string, father: string, mother: string): PlannedStop | null {
  const sides = [father, mother].map((parentId) => ({
    id: parentId,
    originIds: nearestKnownAncestors(parentId),
  }));
  const sourceIds = sides.flatMap(({ originIds }) => originIds);
  if (sourceIds.length === 0) {
    return null;
  }
  const { meetings } = family();
  const known = meetings.find((meeting) => meeting.father === father && meeting.mother === mother);
  return {
    destinationId: null,
    isAlreadyThere: false,
    meeting: { isKnown: known != null, sides },
    placeId: known?.placeId ?? null,
    sentence: meetingSentence({
      child: isViewer(id) ? journeyTexts.you : firstName(id),
      origins: originsText(sides),
      place: knownPlaceText(known ?? null),
    }),
    sourceIds,
    title: isViewer(id) ? ownMeetingTitle() : meetingTitle(firstName(father), firstName(mother)),
  };
}

function isOwnOrigin({ id, originIds }: MeetingSide): boolean {
  const [nearestId] = originIds;
  return nearestId === id;
}

function knownPlaceText(meeting: Meeting | null): string {
  return meeting == null
    ? ''
    : meetingPlaceText(placeOf(meeting.placeId).inText, meeting.year ?? null);
}

function nearestKnownAncestors(id: string): ReadonlyArray<string> {
  const known = [...ancestorDepths(id)].filter(([ancestorId]) => hasOrigin(ancestorId));
  const nearest = least(known.map(([, level]) => level));
  return known.flatMap(([ancestorId, level]) => (level === nearest ? [ancestorId] : []));
}

function originsText(sides: ReadonlyArray<MeetingSide>): string {
  const places = sides.map((side) => {
    const [place = ''] = placeTexts(side);
    return place;
  });
  const [firstPlace = ''] = places;
  const isShared =
    sides.every((side) => isOwnOrigin(side)) && places.every((place) => place === firstPlace);
  if (isShared) {
    const verb = sides.some(({ id }) => isAlive(id)) ? OriginVerb.IS : OriginVerb.WAS;
    return originText(
      sides.map(({ id }) => firstName(id)),
      verb,
      firstPlace,
    );
  }
  return meetingOriginsText(sides.map((side) => sideText(side)));
}

function placeTexts({ originIds }: MeetingSide): ReadonlyArray<string> {
  return originPlaceIds(originIds).map((placeId) => placeOf(placeId).fromText);
}

function sideText(side: MeetingSide): string {
  const name = firstName(side.id);
  if (side.originIds.length === 0) {
    return unknownOriginText(name, !isAlive(side.id));
  }
  const places = placeTexts(side);
  const [ownPlace = ''] = places;
  return isOwnOrigin(side)
    ? originText([name], isAlive(side.id) ? OriginVerb.IS : OriginVerb.WAS, ownPlace)
    : familyOriginText(name, places);
}
