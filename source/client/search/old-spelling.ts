import { normalizedText } from '#source/client/family/names';

const spellings = [
  [/chr/gu, 'cr'],
  [/parochi/gu, 'paroqui'],
  [/ph/gu, 'f'],
  [/([rt])h/gu, '$1'],
  [/y/gu, 'i'],
  [/z/gu, 's'],
  [/mp(?=[ct])/gu, 'n'],
  [/[cp]t/gu, 't'],
  [/cqu/gu, 'qu'],
  [/mn/gu, 'n'],
  [/^sc(?=[ei])/gu, 'c'],
  [/^ign/gu, 'in'],
  [/^h(?=ont|um)/gu, ''],
  [/([aeiou])h(?=[aeiou])/gu, '$1'],
  [/([bcdfglmnpt])\1/gu, '$1'],
] as const;
const endings = [
  [/ae(s?)$/u, 'ai$1'],
  [/eo(s?)$/u, 'eu$1'],
  [/am$/u, 'ao'],
] as const;
const known = new Map<string, Spelling>();

export function spellingOf(word: string): Spelling {
  const spelling = known.get(word) ?? newSpelling(word);
  known.set(word, spelling);
  return spelling;
}

export function isSameWord(written: Spelling, searched: Spelling): boolean {
  return written.start.startsWith(searched.start) || written.whole === searched.whole;
}

function newSpelling(word: string): Spelling {
  const start = respelled(normalizedText(word), spellings);
  return { start, whole: respelled(start, endings) };
}

function respelled(word: string, rules: ReadonlyArray<readonly [RegExp, string]>): string {
  let text = word;
  for (const [pattern, replacement] of rules) {
    text = text.replace(pattern, replacement);
  }
  return text;
}

export type Spelling = { start: string; whole: string };
