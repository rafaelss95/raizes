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
    return shownPlace(place, kind, isFirst);
  });
  return { places: shown, reason: null, text: shown.map((place) => placeText(place)).join('; ') };
}

function placeGroups(
  places: ReadonlyArray<PersonPlace>,
  rowLabel: string,
): ReadonlyArray<PlaceGroup> {
  return [...groupedBy(places, ({ label }) => label)].map(([label, group]) => {
    const [first] = group;
    if (first != null && group.length === 1) {
      const kind = label === rowLabel ? null : kindOf(first);
      return { label: null, places: [shownPlace(first, kind)] };
    }
    const isNamed = label !== rowLabel && !group.some(({ fact }) => fact === LifeFact.BIRTH);
    return { label: isNamed ? label : null, places: group.map((place) => shownPlace(place)) };
  });
}

export function placesHtml(places: ReadonlyArray<PersonPlace>, rowLabel: string): string {
  const groups = placeGroups(places, rowLabel).map((group) => groupHtml(group));
  return groups.length === 0 ? '' : `<div class="places">${groups.join('')}</div>`;
}

function groupHtml({ label, places }: PlaceGroup): string {
  const [only] = places;
  if (only != null && places.length === 1) {
    return placeHtml(only);
  }
  const items = places.map((place) => `<li>${placeHtml(place)}</li>`).join('');
  return `<div class="place-group">${kindHtml(label)}<ul class="place-list">${items}</ul></div>`;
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

export function placeHtml({ address, kind, mapLabel, name, note }: ShownPlace): string {
  return `<a class="place" href="${escapedHtml(address)}" target="_blank" rel="noopener noreferrer" data-label="${panelCopy.openInMap}" aria-label="${escapedHtml(mapLabel)}">${MAP_PIN}<span class="place-text">${kindHtml(kind)}<span class="place-name">${escapedHtml(name)}</span>${escapedHtml(note)}</span></a>`;
}

function placeText({ kind, name, note }: ShownPlace): string {
  return `${kind == null ? '' : `${kind}: `}${name}${note}`;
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

function shownPlace(
  personPlace: PersonPlace,
  kind: string | null = null,
  isFirst = true,
): ShownPlace {
  const { label, place } = personPlace;
  const address = `${MAP_ADDRESS}${encodeURIComponent(place)}`;
  const words = placeWords(personPlace, isFirst);
  const mapLabel = panelCopy.placeWithMap(label, `${words.name}${words.note}`);
  return { address, kind, mapLabel, ...words };
}

export type FactPlace = { places: ReadonlyArray<ShownPlace>; reason: string | null; text: string };

type MapPlace = { address: string; kind: string | null; mapLabel: string };

type PlaceGroup = { label: string | null; places: ReadonlyArray<ShownPlace> };

type PlaceWords = { name: string; note: string };

export type ShownPlace = MapPlace & PlaceWords;
