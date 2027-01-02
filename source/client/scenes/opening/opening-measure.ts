import type { SentenceFit } from '#source/client/design-system/film-ending';
import type { OpeningNarration } from '#source/client/scenes/opening/opening-narration';
import { FilmStage, SentenceLines } from '#source/client/design-system/film-ending';
import { parentIds } from '#source/client/family/relatives';
import { whoText } from '#source/client/scenes/opening/opening-narration';
import {
  ancestorCountText,
  enteredGenerationText,
  unknownAncestorsText,
} from '#source/client/texts/opening-texts';

const FOOTER_MARGIN_IN_PIXELS = 12;
const SAMPLE_ANCESTOR_COUNT = 88;
const sampleGeneration = { count: 6, isWomenOnly: false, isYou: true, level: 5 } as const;
const SMALLEST_SENTENCE_IN_PIXELS = 17;
export const balancedSentence: SentenceFit = { lines: SentenceLines.BALANCED, size: null };
export const sentenceOnOneLine: SentenceFit = { lines: SentenceLines.ONE, size: null };

export function firstSentenceFit(id: string): SentenceFit {
  return parentIds(id).length > 0 ? sentenceOnOneLine : balancedSentence;
}

export function footerHeight(opening: Element, end: Element): number {
  const first = [...end.children].find((part) => part.getBoundingClientRect().height > 0) ?? end;
  return (
    opening.getBoundingClientRect().bottom -
    first.getBoundingClientRect().top +
    FOOTER_MARGIN_IN_PIXELS
  );
}

export function narrowerFit({ fontSize, room, width }: SentenceSize): SentenceFit | null {
  const fit = Math.min(1, room / Math.max(1, width));
  if (fit === 1) {
    return null;
  }
  const size = Math.floor(fontSize * fit * 10) / 10 - 0.3;
  return { lines: SentenceLines.ONE, size: Math.max(SMALLEST_SENTENCE_IN_PIXELS, size) };
}

export function sampleNarration(id: string): OpeningNarration {
  const hasParents = parentIds(id).length > 0;
  return {
    ancestorCount: hasParents ? SAMPLE_ANCESTOR_COUNT : null,
    caption: '',
    extra: enteredGenerationText(sampleGeneration),
    sentence: hasParents
      ? ancestorCountText(SAMPLE_ANCESTOR_COUNT, whoText(id))
      : unknownAncestorsText(whoText(id)),
    stage: FilmStage.COUNTING,
  };
}

type SentenceSize = { fontSize: number; room: number; width: number };
