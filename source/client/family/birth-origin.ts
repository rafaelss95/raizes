import type { Person, PersonPlace } from '#source/client/family/family-types';
import { LifeFact } from '#source/client/family/family-types';
import { Country, originCopy } from '#source/client/texts/origin-texts';

const SEPARATOR = ', ';
const countries = Object.values(Country);

export function birthOrigin({ places = [] }: Person): BirthOrigin | null {
  const births = places.filter(
    ({ fact, label }) =>
      fact === LifeFact.BIRTH || (fact == null && originCopy.isOriginLabel(label)),
  );
  if (births.length > 0) {
    return commonOrigin(births);
  }
  const baptism = commonOrigin(places.filter(({ fact }) => fact === LifeFact.BAPTISM));
  return baptism == null ? null : { ...baptism, isProbable: true };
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
