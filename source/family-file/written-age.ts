import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { normalizedText } from '#source/client/family/names';
import { numberWords, PART_OF_YEAR_PATTERN } from '#source/client/texts/recorded-facts-texts';

const NUMBER_PATTERN = /\d+/u;
const TENS_STEP = 10;
const WORD_PATTERN = /\p{L}+/gu;
const valueByWord = new Map<string, number>(
  [wordValues(numberWords.units, 1), wordValues(numberWords.tens, TENS_STEP)].flat(),
);

export function yearsOfAge(text: string): number | null {
  const age = normalizedText(text);
  if (PART_OF_YEAR_PATTERN.test(age)) {
    return null;
  }
  const [digits] = NUMBER_PATTERN.exec(age) ?? [];
  if (digits != null) {
    return numberFrom(digits);
  }
  let years = 0;
  for (const word of age.match(WORD_PATTERN) ?? []) {
    years += valueByWord.get(word) ?? 0;
  }
  return years === 0 ? null : years;
}

function wordValues(
  words: ReadonlyArray<ReadonlyArray<string>>,
  size: number,
): ReadonlyArray<readonly [string, number]> {
  return words.flatMap((names, index) => names.map((name) => [name, index * size] as const));
}
