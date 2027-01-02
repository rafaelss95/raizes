import type { LetterSize } from '#source/client/scenes/print-tree/letter-outlines';
import { cardYears } from '#source/client/family/card-dates';
import { family, personOf } from '#source/client/family/family-store';
import { ancestorDepths } from '#source/client/family/relatives';
import { textWidth } from '#source/client/scenes/print-tree/letter-outlines';
import { cardCopy, nameParticles } from '#source/client/texts/card-texts';
import { printTexts } from '#source/client/texts/print-texts';
import { greatest } from '#source/domain/extremes';

export function branchNames(rootId: string): ReadonlyArray<string> {
  const ancestors = ancestorDepths(rootId);
  return family().branches.flatMap(({ basePeople, name }) =>
    basePeople.some((id) => ancestors.has(id)) ? [name] : [],
  );
}

export function posterDates(id: string): string {
  const person = personOf(id);
  const years = person.isDeceased === true ? cardYears(person) : '';
  return years === cardCopy.full.deceasedWithoutDate ? '' : years;
}

export function posterName(id: string): string {
  const { isPlaceholder, name } = personOf(id);
  return isPlaceholder === true ? printTexts.unnamedChild : name;
}

export function wrappedLines(
  text: string,
  style: LetterSize,
  { lineCount, width }: LineLimits,
): WrappedLines {
  const words = joinedWords(text);
  let best = { lines: [words.join(' ')], width: textWidth(words.join(' '), style) };
  for (
    let count = 2;
    count <= Math.min(lineCount, words.length) && best.width > width;
    count += 1
  ) {
    for (const lines of splits(words, count)) {
      const longest = greatest(lines.map((line) => textWidth(line, style)));
      if (longest < best.width) {
        best = { lines: [...lines], width: longest };
      }
    }
  }
  return best;
}

function joinedWords(text: string): ReadonlyArray<string> {
  const words: string[] = [];
  let particle = '';
  for (const word of text.split(' ')) {
    if (nameParticles.has(word)) {
      particle += `${word} `;
      continue;
    }
    words.push(`${particle}${word}`);
    particle = '';
  }
  return words;
}

function splits(words: ReadonlyArray<string>, count: number): ReadonlyArray<ReadonlyArray<string>> {
  if (count === 1) {
    return [[words.join(' ')]];
  }
  return words.slice(0, words.length - count + 1).flatMap((_word, index) => {
    const first = words.slice(0, index + 1).join(' ');
    return splits(words.slice(index + 1), count - 1).map((rest) => [[first], rest].flat());
  });
}

type LineLimits = { lineCount: number; width: number };

export type WrappedLines = { lines: ReadonlyArray<string>; width: number };
