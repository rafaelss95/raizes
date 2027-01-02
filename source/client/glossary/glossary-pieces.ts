import type { GlossaryEntry } from '#source/client/glossary/glossary-entries';
import type { GlossaryMatch } from '#source/client/glossary/glossary-matches';
import { glossaryMatches } from '#source/client/glossary/glossary-matches';

export function glossaryPieces(texts: ReadonlyArray<RunningText>): ReadonlyArray<MarkedText> {
  const markedIds = new Set<string>();
  return texts.map((parts) => {
    const matches = glossaryMatches(parts.join('')).filter(({ entry: { id } }) => {
      const isFirst = !markedIds.has(id);
      markedIds.add(id);
      return isFirst;
    });
    return piecesOfParts(parts, matches);
  });
}

function piecesOfParts(parts: RunningText, matches: ReadonlyArray<GlossaryMatch>): MarkedText {
  let partStart = 0;
  let matchIndex = 0;
  return parts.map((part) => {
    const partEnd = partStart + part.length;
    const pieces: GlossaryPiece[] = [];
    let place = partStart;
    const addUntil = (end: number, entry: GlossaryEntry | null): void => {
      if (end > place) {
        pieces.push({ entry, text: part.slice(place - partStart, end - partStart) });
        place = end;
      }
    };
    for (
      let match = matches[matchIndex];
      match != null && match.start < partEnd;
      match = matches[matchIndex]
    ) {
      addUntil(match.start, null);
      addUntil(Math.min(match.end, partEnd), match.entry);
      if (match.end > partEnd) {
        break;
      }
      matchIndex += 1;
    }
    addUntil(partEnd, null);
    partStart = partEnd;
    return pieces;
  });
}

export type GlossaryPiece = { entry: GlossaryEntry | null; text: string };

type MarkedText = ReadonlyArray<ReadonlyArray<GlossaryPiece>>;

type RunningText = ReadonlyArray<string>;
