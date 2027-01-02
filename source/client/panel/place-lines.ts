import type { PersonPlace } from '#source/client/family/family-types';
import { LifeFact } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { capitalized } from '#source/client/texts/joined-text';
import { panelCopy } from '#source/client/texts/panel-texts';
import { placeCopy, shortPlaceText, stateAloneOrNull } from '#source/client/texts/place-texts';
import { inStateText } from '#source/client/texts/state-texts';

const MAP_ADDRESS = 'https://www.google.com/maps/search/?api=1&query=';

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

export function placeSets(
  places: ReadonlyArray<PersonPlace>,
  rowLabel: string,
): ReadonlyArray<PlaceSet> {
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

function kindOf({ fact, label }: PersonPlace): string | null {
  const isBirth = fact === LifeFact.BIRTH;
  return isBirth ? null : label;
}

function noteOf(words: ReadonlyArray<string>): string {
  return words.length === 0 ? '' : ` (${words.join(', ')})`;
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

export type PlaceSet = { label: string | null; places: ReadonlyArray<ShownPlace> };

type PlaceWords = { name: string; note: string };

export type ShownPlace = MapPlace & PlaceWords;
