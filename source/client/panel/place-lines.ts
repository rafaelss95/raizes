import type { PersonPlace } from '#source/client/family/family-types';
import { escapedHtml } from '#source/client/page/dom';
import { panelCopy } from '#source/client/texts/panel-texts';
import { probablePlaceText, shortPlaceText } from '#source/client/texts/place-texts';

const MAP_ADDRESS = 'https://www.google.com/maps/search/?api=1&query=';
const MAP_PIN =
  '<svg class="place-pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s6.500-5.600 6.500-10.800a6.500 6.500 0 0 0-13 0C5.500 15.400 12 21 12 21z"/><circle cx="12" cy="10.200" r="2.300"/></svg>';

export function placesHtml(places: ReadonlyArray<PersonPlace>, rowLabel: string): string {
  return places.length === 0
    ? ''
    : `<div class="places">${places.map((place) => placeHtml(place, rowLabel)).join('')}</div>`;
}

function placeHtml({ isProbable, label, place }: PersonPlace, rowLabel: string): string {
  const address = `${MAP_ADDRESS}${encodeURIComponent(place)}`;
  const shortText = shortPlaceText(place);
  const text = isProbable === true ? probablePlaceText(shortText) : shortText;
  const kind = label === rowLabel ? '' : `<span class="kind">${escapedHtml(label)}:</span> `;
  return `<a class="place" href="${escapedHtml(address)}" target="_blank" rel="noopener noreferrer" data-label="${panelCopy.openInMap}" aria-label="${escapedHtml(panelCopy.placeWithMap(label, text))}"><span>${kind}${escapedHtml(text)}</span>${MAP_PIN}</a>`;
}
