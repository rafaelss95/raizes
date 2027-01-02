import type { JourneyScene } from '#source/client/scenes/journey/journey-types';
import { findPerson } from '#source/client/family/family-store';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import { joinedPlacesText, placeAndStateText } from '#source/client/texts/journey-texts';

const PAUSE_AFTER_PULL_BACK_IN_SECONDS = 0.5;
export const untoldStory: JourneyStory = {
  chosenPlaceId: null,
  isArrived: false,
  personIds: [],
  sentence: '',
  title: '',
};

export function areaPlaceIds({ joinedTo }: JourneyScene, placeId: string): ReadonlyArray<string> {
  return [...joinedTo].flatMap(([joined, target]) => (target === placeId ? [joined] : []));
}

function isSameStory(story: JourneyStory, next: JourneyStory): boolean {
  return (
    story.isArrived === next.isArrived &&
    story.personIds.length === next.personIds.length &&
    story.sentence === next.sentence &&
    story.title === next.title
  );
}

export function personWithoutPlace({ id, isPlaceKnown, stops }: JourneyScene): string | null {
  if (!isPlaceKnown) {
    return id;
  }
  const isMeetingUnknown = stops.some(({ meeting }) => meeting?.isKnown === false);
  return isMeetingUnknown ? (findPerson(id)?.mother ?? null) : null;
}

export function placeStory(
  scene: JourneyScene,
  story: JourneyStory,
  placeId: string,
): JourneyStory {
  const { name, state = null } = placeOf(placeId);
  const joined = areaPlaceIds(scene, placeId).map((joinedId) => placeOf(joinedId).name);
  return {
    ...story,
    chosenPlaceId: placeId,
    personIds: scene.onMap.get(placeId) ?? scene.places.get(placeId) ?? [],
    sentence: '',
    title: joinedPlacesText(placeAndStateText(name, state), joined),
  };
}

export function storyAt(scene: JourneyScene, story: JourneyStory, time: number): JourneyStory {
  const isArrived =
    time >= scene.pullBackTime + PAUSE_AFTER_PULL_BACK_IN_SECONDS || scene.stops.length === 0;
  const stop = scene.stops.find(({ endTime, startTime }) => time >= startTime && time < endTime);
  const told = isArrived ? scene.ending : stop;
  if (told == null || (isArrived && story.chosenPlaceId != null)) {
    return story.isArrived === isArrived ? story : { ...story, isArrived };
  }
  const { sentence, title } = told;
  const next = { ...story, isArrived, personIds: [], sentence, title };
  return isSameStory(story, next) ? story : next;
}

export type JourneyStory = {
  chosenPlaceId: string | null;
  isArrived: boolean;
  personIds: ReadonlyArray<string>;
  sentence: string;
  title: string;
};
