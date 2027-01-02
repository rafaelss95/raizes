import type { DocumentLine, FamilyDocument } from '#source/client/family/family-types';
import { isJoinedToNext, joinedText } from '#source/client/scenes/documents/line-joins';
import { isSignature } from '#source/client/texts/documents-texts';

const EDITOR_MARK_PATTERN = /\[(?:sic|\?|\.{3})\]|\/\//gu;
const LONGEST_PHRASE_IN_LINES = 5;
const PERSON_PATTERN = /\[([^|\]]+)\|\w+\]/gu;
const PHRASE_END_PATTERN = /[.;:!?]$/u;
const SPACE_PATTERN = /\s+/gu;
const sentences = new Intl.Segmenter('pt-BR', { granularity: 'sentence' });

export function sentencesOf(text: string): ReadonlyArray<string> {
  return [...sentences.segment(text)].map(({ segment }) => segment);
}

export function transcribedPhrases(
  { passages }: FamilyDocument,
  startLine = 0,
): ReadonlyArray<LinePhrase> {
  const phrases: LinePhrase[] = [];
  const spokenLines = passages.flatMap(({ lines }) => lines).slice(startLine);
  let lineCount = 0;
  let text = '';
  for (const [index, line] of spokenLines.entries()) {
    lineCount += 1;
    text += spokenLine(line, spokenLines[index + 1]);
    const isLast = index === spokenLines.length - 1;
    if (isLast || isPhraseEnd(line) || lineCount === LONGEST_PHRASE_IN_LINES) {
      phrases.push({
        firstLine: startLine + index + 1 - lineCount,
        lineCount,
        text: cleanPhrase(text),
      });
      lineCount = 0;
      text = '';
    }
  }
  return phrases;
}

function cleanPhrase(text: string): string {
  return text.replaceAll(EDITOR_MARK_PATTERN, ' ').replaceAll(SPACE_PATTERN, ' ').trim();
}

function isPhraseEnd({ text }: DocumentLine): boolean {
  return PHRASE_END_PATTERN.test(text) || isSignature(text);
}

function spokenLine(line: DocumentLine, next: DocumentLine | undefined): string {
  const plain = joinedText(line.text, next).replaceAll(PERSON_PATTERN, '$1');
  return isJoinedToNext(line) ? plain : `${plain} `;
}

export type LinePhrase = { firstLine: number; lineCount: number; text: string };
