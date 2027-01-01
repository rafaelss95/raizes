import { wordsOf } from '#source/client/search/found-words';
import { nameParticles } from '#source/client/texts/card-texts';

const FEWEST_WORDS = 2;
const KEY_SEPARATOR = ',';
const PARENTHESES_PATTERN = /\s*\(.*?\)/gu;
const UNREAD_PATTERN = /[[\]?]|-$/u;
const WORD_SEPARATOR = '-';
const nameSpellings = [
  [/oel$/u, 'uel'],
  [/oes$/u, 'ois'],
  [/ea$/u, 'eia'],
  [/eredo$/u, 'eiredo'],
] as const;

export function godparentKey({ baptismId, isUnread = false, name }: WrittenGodparent): string {
  const words = nameWords(name);
  const key = words.join(WORD_SEPARATOR);
  const isWhole = words.length >= FEWEST_WORDS && !isUnread && !UNREAD_PATTERN.test(name);
  return isWhole ? key : [key, baptismId].join(KEY_SEPARATOR);
}

export function nameWords(name: string): ReadonlyArray<string> {
  return wordsOf(name.replaceAll(PARENTHESES_PATTERN, '')).flatMap(({ spelling }) => {
    let word = spelling.whole;
    for (const [pattern, replacement] of nameSpellings) {
      word = word.replace(pattern, replacement);
    }
    return nameParticles.has(word) ? [] : [word];
  });
}

type WrittenGodparent = { baptismId: string; isUnread?: boolean; name: string };
