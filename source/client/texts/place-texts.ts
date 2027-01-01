import { stateNames } from '#source/client/texts/map-texts';

const BRAZILIAN_CITY_PATTERN = /, (?<state>[A-Z]{2}), Brasil$/u;
const COUNTRY_END = ', Brasil';
const knownStates: ReadonlySet<string> = new Set(stateNames.values());
export const placeCopy = {
  endPattern: '(?=[,:;]|$)(?:, onde foi batizad[ao])?',
  startPattern:
    '(?:(?:^|, |; )(?:em |hoje |natural d[aeo] (?:Estado d[aeo] )?|sepultad[ao] em )?|(?<=Igreja Paroquial) de )',
  state: 'Estado',
} as const;

export function probablePlaceText(place: string): string {
  return `${place} (provável)`;
}

export function stateAloneOrNull(place: string): string | null {
  const name = place.endsWith(COUNTRY_END) ? place.slice(0, -COUNTRY_END.length) : null;
  return name != null && knownStates.has(name) ? name : null;
}

export function shortPlaceText(place: string): string {
  return place.replace(BRAZILIAN_CITY_PATTERN, '/$<state>');
}
