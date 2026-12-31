import { tourTexts } from '#source/client/texts/tour-texts';

export function newTourElements(): TourElements {
  const area = madeElement('div', 'tour-area');
  const light = madeElement('div', 'tour-light');
  const count = madeElement('p', 'tour-count');
  const title = madeElement('h2', 'tour-title');
  const text = madeElement('p', 'tour-text');
  const skip = madeElement('button', 'button tour-button');
  const next = madeElement('button', 'button primary tour-button');
  const words = madeElement('div', 'tour-words');
  const actions = madeElement('div', 'tour-actions');
  const note = madeElement('div', 'tour-note');
  const tour = madeElement('div', 'tour');
  light.setAttribute('aria-hidden', 'true');
  skip.textContent = tourTexts.skip;
  skip.setAttribute('type', 'button');
  next.setAttribute('type', 'button');
  words.setAttribute('aria-live', 'polite');
  words.append(count, title, text);
  actions.append(skip, next);
  note.setAttribute('aria-label', tourTexts.label);
  note.setAttribute('aria-modal', 'true');
  note.setAttribute('role', 'dialog');
  note.setAttribute('tabindex', '-1');
  note.append(words, actions);
  tour.toggleAttribute('hidden', true);
  for (const [name, element] of Object.entries({ light, next, note, skip, title })) {
    element.dataset.element = `tour-${name}`;
  }
  tour.dataset.element = 'tour';
  tour.append(area, light, note);
  document.body.append(tour);
  return { area, count, light, next, note, skip, text, title, tour };
}

export function writeTourText(elements: TourElements, step: TourText, place: StepPlace): void {
  const { count, next, skip, text, title } = elements;
  count.textContent = tourTexts.step(place.index + 1, place.count);
  title.textContent = step.title;
  text.textContent = step.text;
  next.textContent = step.next;
  skip.toggleAttribute('hidden', place.index + 1 === place.count);
}

function madeElement(tag: string, className: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  return element;
}

type StepPlace = { count: number; index: number };

export type TourElements = {
  area: HTMLElement;
  count: HTMLElement;
  light: HTMLElement;
  next: HTMLElement;
  note: HTMLElement;
  skip: HTMLElement;
  text: HTMLElement;
  title: HTMLElement;
  tour: HTMLElement;
};

export type TourText = { next: string; text: string; title: string };
