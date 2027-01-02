import type { PersonPlace } from '#source/client/family/family-types';
import { LifeFact } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { escapedHtml } from '#source/client/page/dom';
import { capitalized } from '#source/client/texts/joined-text';
import { panelCopy } from '#source/client/texts/panel-texts';
import { placeCopy, shortPlaceText, stateAloneOrNull } from '#source/client/texts/place-texts';
import { inStateText } from '#source/client/texts/state-texts';

const MAP_ADDRESS = 'https://www.google.com/maps/search/?api=1&query=';
const MAP_PIN =
  '<svg class="place-pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s6.500-5.600 6.500-10.800a6.500 6.500 0 0 0-13 0C5.500 15.400 12 21 12 21z"/><circle cx="12" cy="10.200" r="2.300"/></svg>';

export function factPlace(
  places: ReadonlyArray<PersonPlace>,
  rowLabel: string,
  textBefore = '',
): FactPlace {
  const shown = places.map((place, index) => {
    const kind = place.label === rowLabel ? null : kindOf(place);
    const isFirst = index === 0 && textBefore.length === 0 && kind == null;
    const { name, note } = placeWords(place, isFirst);
    return {
      html: `<span class="fact-place">${placeHtml(place, kindHtml(kind), isFirst)}</span>`,
      text: `${kind == null ? '' : `${kind}: `}${name}${note}`,
    };
  });
  return {
    html: shown.map(({ html }) => html).join('; '),
    text: shown.map(({ text }) => text).join('; '),
  };
}

export function placesHtml(places: ReadonlyArray<PersonPlace>, rowLabel: string): string {
  return places.length === 0
    ? ''
    : `<div class="places">${[...groupedBy(places, ({ label }) => label)].map(([label, group]) => groupHtml(label, group, rowLabel)).join('')}</div>`;
}

function groupHtml(label: string, places: ReadonlyArray<PersonPlace>, rowLabel: string): string {
  const [first] = places;
  if (first != null && places.length === 1) {
    return placeHtml(first, label === rowLabel ? '' : kindHtml(kindOf(first)));
  }
  const isNamed = label !== rowLabel && !places.some(({ fact }) => fact === LifeFact.BIRTH);
  const kind = isNamed ? kindHtml(label) : '';
  const items = places.map((place) => `<li>${placeHtml(place)}</li>`).join('');
  return `<div class="place-group">${kind}<ul class="place-list">${items}</ul></div>`;
}

function kindHtml(label: string | null): string {
  return label == null ? '' : `<span class="kind">${escapedHtml(label)}:</span> `;
}

function kindOf({ fact, label }: PersonPlace): string | null {
  const isBirth = fact === LifeFact.BIRTH;
  return isBirth ? null : label;
}

function noteOf(words: ReadonlyArray<string>): string {
  return words.length === 0 ? '' : ` (${words.join(', ')})`;
}

function placeHtml(personPlace: PersonPlace, kind = '', isFirst = true): string {
  const { label, place } = personPlace;
  const address = `${MAP_ADDRESS}${encodeURIComponent(place)}`;
  const { name, note } = placeWords(personPlace, isFirst);
  const text = `${name}${note}`;
  return `<a class="place" href="${escapedHtml(address)}" target="_blank" rel="noopener noreferrer" data-label="${panelCopy.openInMap}" aria-label="${escapedHtml(panelCopy.placeWithMap(label, text))}">${MAP_PIN}<span class="place-text">${kind}<span class="place-name">${escapedHtml(name)}</span>${escapedHtml(note)}</span></a>`;
}

function placeWords({ fact, isProbable, place }: PersonPlace, isFirst: boolean): PlaceWords {
  const state = stateAloneOrNull(place);
  const doubts = isProbable === true ? [placeCopy.probable] : [];
  if (state == null || fact == null) {
    return { name: state ?? shortPlaceText(place), note: noteOf(doubts) };
  }
  const words = inStateText(state);
  return {
    name: isFirst ? capitalized(words) : words,
    note: noteOf([...doubts, placeCopy.cityUnknown]),
  };
}

export type FactPlace = { html: string; text: string };

type PlaceWords = { name: string; note: string };
