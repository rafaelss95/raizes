import type { PersonPlace } from '#source/client/family/family-types';
import { LifeFact } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { escapedHtml } from '#source/client/page/dom';
import { panelCopy } from '#source/client/texts/panel-texts';
import {
  placeCopy,
  probablePlaceText,
  shortPlaceText,
  stateAloneOrNull,
} from '#source/client/texts/place-texts';

const MAP_ADDRESS = 'https://www.google.com/maps/search/?api=1&query=';
const MAP_PIN =
  '<svg class="place-pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s6.500-5.600 6.500-10.800a6.500 6.500 0 0 0-13 0C5.500 15.400 12 21 12 21z"/><circle cx="12" cy="10.200" r="2.300"/></svg>';

export function factPlaceHtml(places: ReadonlyArray<PersonPlace>, rowLabel: string): string {
  return places
    .map((place) => {
      const kind = place.label === rowLabel ? '' : kindHtml(kindOf(place));
      return `<span class="fact-place">${placeHtml(place, kind)}</span>`;
    })
    .join('; ');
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

function kindOf({ fact, label, place }: PersonPlace): string | null {
  const isBirthplace = fact === LifeFact.BIRTH;
  const birthplaceKind = stateAloneOrNull(place) == null ? null : placeCopy.state;
  return isBirthplace ? birthplaceKind : label;
}

function placeHtml({ isProbable, label, place }: PersonPlace, kind = ''): string {
  const address = `${MAP_ADDRESS}${encodeURIComponent(place)}`;
  const shortText = stateAloneOrNull(place) ?? shortPlaceText(place);
  const text = isProbable === true ? probablePlaceText(shortText) : shortText;
  return `<a class="place" href="${escapedHtml(address)}" target="_blank" rel="noopener noreferrer" data-label="${panelCopy.openInMap}" aria-label="${escapedHtml(panelCopy.placeWithMap(label, text))}"><span class="place-name">${kind}${escapedHtml(text)}</span>${MAP_PIN}</a>`;
}
