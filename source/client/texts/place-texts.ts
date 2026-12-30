const BRAZILIAN_CITY_PATTERN = /, (?<state>[A-Z]{2}), Brasil$/u;
export const placeCopy = {
  endPattern: '(?=[,:;]|$)(?:, onde foi batizad[ao])?',
  startPattern:
    '(?:(?:^|, |; )(?:em |hoje |natural d[aeo] (?:Estado d[aeo] )?|sepultad[ao] em )?|(?<=Igreja Paroquial) de )',
} as const;

export function probablePlaceText(place: string): string {
  return `${place} (provável)`;
}

export function shortPlaceText(place: string): string {
  return place.replace(BRAZILIAN_CITY_PATTERN, '/$<state>');
}
