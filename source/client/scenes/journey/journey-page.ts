import type { JourneyScene } from '#source/client/scenes/journey/journey-types';
import { canEditPerson } from '#source/client/access/edit-right';
import { findPerson } from '#source/client/family/family-store';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName } from '#source/client/family/names';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { canvasOf } from '#source/client/scenes/camera/canvas-frame';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import { writeAnimatedText } from '#source/client/scenes/opening/animated-text';
import {
  joinedPlacesText,
  journeyTexts,
  placeAndStateText,
} from '#source/client/texts/journey-texts';

export function areaPlaceIds({ joinedTo }: JourneyScene, placeId: string): ReadonlyArray<string> {
  return [...joinedTo].flatMap(([joined, target]) => (target === placeId ? [joined] : []));
}

export function journeyElements(): JourneyElements {
  const viewer = elementOf('journey', HTMLElement);
  return {
    canvas: canvasOf(viewer),
    places: elementOf('journey-places', HTMLElement),
    sentence: elementOf('journey-sentence', HTMLElement),
    skip: elementOf('journey-skip', HTMLElement),
    text: elementOf('journey-text', HTMLElement),
    title: elementOf('journey-title', HTMLElement),
    viewer,
  };
}

export function markChosenPlace({ places }: JourneyElements, placeId: string | null): void {
  for (const element of places.querySelectorAll<HTMLElement>('[data-place]')) {
    element.setAttribute('aria-pressed', String(element.dataset.place === placeId));
  }
}

export function narrateJourney(elements: JourneyElements, narration: JourneyNarration): void {
  const { chosenPlaceId, scene, time } = narration;
  const { sentence, skip, title, viewer } = elements;
  const isFinished = time >= scene.pullBackTime + 0.5 || scene.stops.length === 0;
  const stop = scene.stops.find(({ endTime, startTime }) => time >= startTime && time < endTime);
  const told = isFinished ? scene.ending : stop;
  if (told != null && !(isFinished && chosenPlaceId != null)) {
    writeAnimatedText(title, told.title);
    writeAnimatedText(sentence, told.sentence);
  }
  if (isFinished !== viewer.classList.contains('arrived')) {
    viewer.classList.toggle('arrived', isFinished);
    skip.textContent = isFinished ? journeyTexts.watchAgain : journeyTexts.skip;
  }
}

export function placeButtonsHtml(scene: JourneyScene): string {
  const personId = personWithoutPlace(scene);
  const tellButton =
    personId == null || canEditPerson(personId)
      ? ''
      : `<button type="button" class="journey-place tell-place" data-family-only data-tell="${personId}">${journeyTexts.suggest}</button>`;
  const buttons = [...scene.onMap].map(
    ([placeId, people]) =>
      `<button class="journey-place" type="button" data-place="${placeId}" aria-pressed="false">${escapedHtml(placeOf(placeId).name)}<small class="journey-place-count">${String(people.length)}</small></button>`,
  );
  return `${tellButton}${buttons.join('')}`;
}

export function writePlace(
  { sentence, title }: JourneyElements,
  scene: JourneyScene,
  placeId: string,
): void {
  const { name, state = null } = placeOf(placeId);
  const joined = areaPlaceIds(scene, placeId).map((joinedId) => placeOf(joinedId).name);
  writeAnimatedText(title, joinedPlacesText(placeAndStateText(name, state), joined));
  const people = scene.onMap.get(placeId) ?? scene.places.get(placeId) ?? [];
  const { dataset } = sentence;
  dataset.text = placeId;
  const buttons = people.map((id) => personButtonHtml(id)).join('');
  Object.assign(sentence, { innerHTML: `<div class="journey-people">${buttons}</div>` });
}

function personButtonHtml(id: string): string {
  return `<button class="journey-person" type="button" data-person="${id}">${monogramHtml(id)}<span>${escapedHtml(firstName(id))}</span></button>`;
}

function personWithoutPlace({ id, isPlaceKnown, stops }: JourneyScene): string | null {
  if (!isPlaceKnown) {
    return id;
  }
  const isMeetingUnknown = stops.some(({ meeting }) => meeting?.isKnown === false);
  return isMeetingUnknown ? (findPerson(id)?.mother ?? null) : null;
}

export type JourneyElements = {
  canvas: HTMLCanvasElement;
  places: HTMLElement;
  sentence: HTMLElement;
  skip: HTMLElement;
  text: HTMLElement;
  title: HTMLElement;
  viewer: HTMLElement;
};

export type JourneyNarration = { chosenPlaceId: string | null; scene: JourneyScene; time: number };
