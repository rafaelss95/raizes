import { placeCopy, shortPlaceText } from '#source/client/texts/place-texts';

const LEFT_COMMA_PATTERN = /^[,;:]\s*/u;
const NOTE_START = ' (';
const SPECIAL_PATTERN = /[$()*+.?[\\\]^{|}]/gu;
const STATE_PATTERN = /^[A-Z]{2}$/u;

export function textWithoutPlaces(text: string, places: ReadonlyArray<string>): string {
  if (places.length === 0) {
    return text;
  }
  const noteStart = text.indexOf(NOTE_START);
  const factEnd = noteStart === -1 ? text.length : noteStart;
  const fact = text
    .slice(0, factEnd)
    .replaceAll(patternOf(places), '')
    .replace(LEFT_COMMA_PATTERN, '');
  return `${fact.charAt(0).toUpperCase()}${fact.slice(1)}${text.slice(factEnd)}`.trim();
}

function patternOf(places: ReadonlyArray<string>): RegExp {
  const spellings = places
    .flatMap((place) => spellingsOf(place))
    .toSorted((one, other) => other.length - one.length)
    .map((spelling) => spelling.replaceAll(SPECIAL_PATTERN, String.raw`\$&`));
  const { endPattern, startPattern } = placeCopy;
  return new RegExp(`${startPattern}(?:${spellings.join('|')})${endPattern}`, 'giu');
}

function spellingsOf(place: string): ReadonlyArray<string> {
  const parts = place.split(', ');
  const country = parts.at(-1) ?? '';
  return parts.slice(0, -1).flatMap((part, index) => {
    const rest = parts.slice(index).join(', ');
    return STATE_PATTERN.test(part) ? [] : [shortPlaceText(rest), `${part}, ${country}`, part];
  });
}
