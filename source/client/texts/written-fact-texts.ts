const LIMIT_PATTERN = /^(?:antes de|década de|depois de)(?=\s)/iu;
export const dateWords = {
  around: (year: string): string => `Por volta de ${year}`,
  aroundPattern: /^(?:por volta de|cerca de|c\.|~)\s*/iu,
  birthday: (date: string): string => `Aniversário em ${date}`,
  birthdayPattern: /^aniversário em\s+/iu,
  born: (date: string): string => `n. ${date}`,
  limitOf: (text: string): string | null => {
    const [limit = null] = LIMIT_PATTERN.exec(text) ?? [];
    return limit?.toLowerCase() ?? null;
  },
  native: (place: string): string => `Natural de ${place}`,
  startPattern:
    /^(?:(?:aniversário em|antes de|década de|depois de|por volta de|cerca de)\s+)?(?:\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}\/\d{1,2}(?![\d/])|\d{4}|\p{L}+\/\d{4})(?=[,;:\s]|$)/iu,
};
const BRAZIL = 'Brasil';
const CITY_PATTERN = /^(?<city>[^/,]+)\/(?<state>[A-Z]{2})$/u;

export function fullPlaceText(place: string): string {
  const { city, state } = CITY_PATTERN.exec(place)?.groups ?? {};
  return city == null || state == null ? place : `${city.trim()}, ${state}, ${BRAZIL}`;
}
