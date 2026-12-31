import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { normalizedText } from '#source/client/family/names';

const COUNT_PATTERN = /\d+/u;
const SEPARATOR_PATTERN = /[^\p{L}\d]+/gu;
const FIRST_TENS = 2;
const TENS = 10;
const teens = 'dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' ');
const tensWords = [
  ['vinte'],
  ['trinta'],
  ['quarenta'],
  ['cinquenta', 'cincoenta'],
  ['sessenta'],
  ['setenta'],
  ['oitenta'],
  ['noventa'],
];
const units = 'zero um dois tres quatro cinco seis sete oito nove'.split(' ');

export function tellsAge(line: string, age: string): boolean {
  const count = COUNT_PATTERN.exec(age)?.at(0);
  const words = spaced(line);
  return (
    count != null &&
    [count, countWords(numberFrom(count))].flat().some((text) => words.includes(spaced(text)))
  );
}

function countWords(count: number): ReadonlyArray<string> {
  const unit = count % TENS;
  const tens = Math.floor(count / TENS);
  if (tens < FIRST_TENS) {
    return [(tens === 0 ? units : teens)[unit] ?? []].flat();
  }
  const words = tensWords[tens - FIRST_TENS] ?? [];
  return unit === 0 ? words : words.map((word) => `${word} e ${units[unit] ?? ''}`);
}

function spaced(text: string): string {
  return ` ${normalizedText(text).replaceAll(SEPARATOR_PATTERN, ' ').trim()} `;
}
