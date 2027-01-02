import type { Person, PersonPlace } from '#source/client/family/family-types';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { twinIds } from '#source/client/family/twins';
import { Country, originCopy } from '#source/client/texts/origin-texts';

const SEPARATOR = ', ';
const countries = Object.values(Country);

export function birthOrigin(person: Person): BirthOrigin | null {
  const { places = [] } = person;
  const births = birthPlaces(person);
  const known = births.length > 0 ? births : twinBirthplace(person)?.places;
  if (known != null) {
    return commonOrigin(known);
  }
  const baptism = commonOrigin(places.filter(({ fact }) => fact === LifeFact.BAPTISM));
  return baptism == null ? null : { ...baptism, isProbable: true };
}

export function twinBirthplace(person: Person): TwinBirthplace | null {
  if (birthPlaces(person).length > 0) {
    return null;
  }
  const [known = null] = twinIds(person.id).flatMap((twinId) => {
    const places = birthPlaces(personOf(twinId));
    return places.length === 0 ? [] : [{ places, twinId }];
  });
  return known;
}

function birthPlaces({ places = [] }: Person): ReadonlyArray<PersonPlace> {
  return places.filter(
    ({ fact, label }) =>
      fact === LifeFact.BIRTH || (fact == null && originCopy.isOriginLabel(label)),
  );
}

function commonOrigin(places: ReadonlyArray<PersonPlace>): BirthOrigin | null {
  const origins = places.map((place) => originIn(place));
  const [first = null] = origins;
  if (first == null || origins.some((origin) => origin?.country !== first.country)) {
    return null;
  }
  return {
    country: first.country,
    isProbable: origins.some((origin) => origin?.isProbable !== false),
    state: origins.every((origin) => origin?.state === first.state) ? first.state : null,
  };
}

function originIn({ isProbable = false, place }: PersonPlace): BirthOrigin | null {
  const [countryName, stateName = ''] = place.split(SEPARATOR).toReversed();
  const country = countries.find((name) => name === countryName);
  if (country == null) {
    return null;
  }
  const isBrazilian = country === Country.BRAZIL;
  return { country, isProbable, state: isBrazilian ? originCopy.stateIn(stateName) : null };
}

export type BirthOrigin = { country: Country; isProbable: boolean; state: string | null };

type TwinBirthplace = { places: ReadonlyArray<PersonPlace>; twinId: string };
