import { placeCopy, shortPlaceText } from '#source/client/texts/place-texts';

const LEFT_COMMA_PATTERN = /^[,;:]\s*/u;
const NOTE_START = ' (';
const SPECIAL_PATTERN = /[$()*+.?[\\\]^{|}]/gu;
const STATE_PATTERN = /^[A-Z]{2}$/u;

export function placedText(
  text: string,
  place: string | null,
  places: ReadonlyArray<string>,
): PlacedText {
  const { fact, note } = factAndNote(text);
  const mention = place == null ? null : mentionOf(fact, place);
  if (mention == null) {
    return { after: '', text: textWithoutPlaces(text, places) };
  }
  const before = withoutPlaces(fact.slice(0, mention.start), places);
  const after = withoutPlaces(fact.slice(mention.end), places);
  return before.length === 0
    ? { after: note, text: sentenceOf(after) }
    : { after: `${after}${note}`, text: before };
}

export function textWithoutPlaces(text: string, places: ReadonlyArray<string>): string {
  if (places.length === 0) {
    return text;
  }
  const { fact, note } = factAndNote(text);
  return `${sentenceOf(withoutPlaces(fact, places))}${note}`.trim();
}

function factAndNote(text: string): FactAndNote {
  const noteStart = text.indexOf(NOTE_START);
  const factEnd = noteStart === -1 ? text.length : noteStart;
  return { fact: text.slice(0, factEnd), note: text.slice(factEnd) };
}

function mentionOf(fact: string, place: string): Mention | null {
  const wholeName = withPlainPatterns(shortPlaceText(place));
  const insideName = new RegExp(`${wholeName}${placeCopy.endPattern}`, 'iu');
  const found = patternOf([place]).exec(fact) ?? insideName.exec(fact);
  if (found == null) {
    return null;
  }
  const { index: start } = found;
  const [words] = found;
  return { end: start + words.length, start };
}

function patternOf(places: ReadonlyArray<string>): RegExp {
  const spellings = places
    .flatMap((place) => spellingsOf(place))
    .toSorted((one, other) => other.length - one.length)
    .map((spelling) => withPlainPatterns(spelling));
  const { endPattern, startPattern } = placeCopy;
  return new RegExp(`${startPattern}(?:${spellings.join('|')})${endPattern}`, 'giu');
}

function sentenceOf(fact: string): string {
  const text = fact.replace(LEFT_COMMA_PATTERN, '');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function spellingsOf(place: string): ReadonlyArray<string> {
  const parts = place.split(', ');
  const country = parts.at(-1) ?? '';
  return parts.slice(0, -1).flatMap((part, index) => {
    const rest = parts.slice(index).join(', ');
    const island = `${part}, ${placeCopy.islandOf}${parts.slice(index + 1).join(', ')}`;
    return STATE_PATTERN.test(part)
      ? []
      : [island, shortPlaceText(rest), `${part}, ${country}`, part];
  });
}

function withoutPlaces(fact: string, places: ReadonlyArray<string>): string {
  return fact.replaceAll(patternOf(places), '');
}

function withPlainPatterns(text: string): string {
  return text.replaceAll(SPECIAL_PATTERN, String.raw`\$&`);
}

type FactAndNote = { fact: string; note: string };

type Mention = { end: number; start: number };

export type PlacedText = { after: string; text: string };
