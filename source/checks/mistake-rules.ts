import type { DocumentMistake } from '#source/client/family/document-record';
import { plainText } from '#source/checks/plain-transcription';
import { MistakeKind } from '#source/client/family/document-record';

const QUOTE_PATTERN = /"([^"]+)"/gu;
const kinds = new Set<string>(Object.values(MistakeKind));

export function mistakeProblems(
  mistake: DocumentMistake,
  { personIds, transcription }: MistakeSources,
): ReadonlyArray<string> {
  const { kind, personIds: subjectIds, proof, right, written } = mistake;
  return [
    kinds.has(kind) ? [] : 'a mistake of an unknown kind',
    subjectIds.length > 0 && subjectIds.every((id) => personIds.has(id))
      ? []
      : 'a mistake about nobody of the tree',
    [proof, right, written].every((text) => text.length > 0)
      ? []
      : 'a mistake without what is written, what is right, or how we know it',
    isInTranscription(mistake, transcription)
      ? []
      : 'a mistake that its transcription does not have',
  ].flat();
}

function isInTranscription({ kind, written }: DocumentMistake, transcription: string): boolean {
  if (kind === MistakeKind.INDEX || transcription.length === 0) {
    return true;
  }
  const quotes = [...written.matchAll(QUOTE_PATTERN)].map(([quote]) => plainText(quote));
  return quotes.length > 0 && quotes.every((quote) => transcription.includes(quote));
}

type MistakeSources = { personIds: ReadonlySet<string>; transcription: string };
