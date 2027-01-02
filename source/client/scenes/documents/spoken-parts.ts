import type { FamilyDocument } from '#source/client/family/family-types';
import type { SpokenPhrase } from '#source/client/scenes/documents/reading-voice';
import { TextPart } from '#source/client/family/document-text';
import { sentencesOf, transcribedPhrases } from '#source/client/scenes/documents/spoken-phrases';
import { joinedPlaces } from '#source/client/scenes/documents/text-places';

export function spokenPhrases(
  familyDocument: FamilyDocument,
  part: TextPart,
  startLine: number,
): ReadonlyArray<SpokenPhrase> {
  switch (part) {
    case TextPart.SUMMARY:
      return sentencePhrases(sentencesOf(familyDocument.modernText));
    case TextPart.TODAY:
      return sentencePhrases((familyDocument.todayText?.sentences ?? []).map(({ text }) => text));
    case TextPart.TRANSCRIPTION: {
      const places = familyDocument.passages.flatMap(({ lines }, passage) =>
        lines.map((_line, index) => ({
          firstLine: index,
          lastLine: index,
          passage,
        })),
      );
      return transcribedPhrases(familyDocument, startLine).map(
        ({ firstLine, lineCount, text }) => ({
          firstItem: firstLine,
          itemCount: lineCount,
          places: joinedPlaces(places.slice(firstLine, firstLine + lineCount)),
          text,
        }),
      );
    }
  }
}

function sentencePhrases(sentences: ReadonlyArray<string>): ReadonlyArray<SpokenPhrase> {
  return sentences.map((text, index) => ({
    firstItem: index,
    itemCount: 1,
    places: [],
    text,
  }));
}
