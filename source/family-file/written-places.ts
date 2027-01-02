import type { PersonPlace } from '#source/client/family/family-types';
import type { StoredPerson, StoredPlace } from '#source/family-file/stored-family';
import { LifeFact } from '#source/client/family/family-types';
import { knownPlace } from '#source/client/family/known-places';
import { panelCopy } from '#source/client/texts/panel-texts';
import { writtenPlaceTexts } from '#source/client/texts/written-place-texts';

const NOTE_START = '(';
const PLACE_START_PATTERN = /^\p{Lu}[^\d]*$/u;
const SEPARATOR = ', ';
const labels = [
  [LifeFact.BIRTH, panelCopy.birthplace],
  [LifeFact.BAPTISM, panelCopy.baptism],
  [LifeFact.MARRIAGE, panelCopy.marriage],
  [LifeFact.DEATH, panelCopy.death],
] as const;

export function withWrittenPlaces(
  person: StoredPerson,
  known: Readonly<Record<string, StoredPlace>>,
): StoredPerson {
  const { places = [] } = person;
  const written = labels.flatMap(([fact, label]): ReadonlyArray<PersonPlace> => {
    const place = places.some((each) => each.fact === fact) ? null : placeIn(person[fact] ?? '');
    return place == null || knownPlace(known, place) == null ? [] : [{ fact, label, place }];
  });
  return written.length === 0 ? person : { ...person, places: [places, written].flat() };
}

function placeIn(text: string): string | null {
  const [fact = ''] = text.split(NOTE_START);
  const parts = fact
    .trim()
    .split(SEPARATOR)
    .map((part, index) => {
      const place = part.replace(writtenPlaceTexts.startPattern, '');
      return index === 0
        ? place.replace(writtenPlaceTexts.islandPattern, writtenPlaceTexts.islandWord)
        : place;
    });
  const written = parts.find((part) => writtenPlaceTexts.cityPattern.test(part)) ?? '';
  const { city, state } = writtenPlaceTexts.cityPattern.exec(written)?.groups ?? {};
  if (city != null && state != null) {
    return writtenPlaceTexts.brazilianCity(city, state);
  }
  const end = parts.findIndex((part) => writtenPlaceTexts.countryPattern.test(part));
  const start = parts.findIndex((part) => PLACE_START_PATTERN.test(part));
  return end === -1 || start === -1 ? null : parts.slice(start, end + 1).join(SEPARATOR);
}
