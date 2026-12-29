import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { OpeningElements } from '#source/client/scenes/opening/opening-elements';
import { parentIds } from '#source/client/family/relatives';
import { whoText } from '#source/client/scenes/opening/opening-narration';
import {
  ancestorCountText,
  enteredGenerationText,
  unknownAncestorsText,
} from '#source/client/texts/opening-texts';

const SAMPLE_ANCESTOR_COUNT = 88;
const sampleGeneration = { count: 6, isWomenOnly: false, isYou: true, level: 5 } as const;
const SMALLEST_SENTENCE_IN_PIXELS = 17;

export function measuredFooter(elements: OpeningElements, id: string): number {
  const { end, extra, number, opening, sentence } = elements;
  const parts = [number, sentence, extra];
  const texts = parts.map((element) => element.textContent);
  const hasParents = parentIds(id).length > 0;
  const wasHidden = end.hidden;
  end.hidden = false;
  end.style.visibility = 'hidden';
  number.textContent = hasParents ? String(SAMPLE_ANCESTOR_COUNT) : '';
  extra.textContent = enteredGenerationText(sampleGeneration);
  sentence.textContent = hasParents
    ? ancestorCountText(SAMPLE_ANCESTOR_COUNT, whoText(id))
    : unknownAncestorsText(whoText(id));
  fitSentence(end, sentence, hasParents);
  const first = hasParents ? number : sentence;
  const footer = opening.getBoundingClientRect().bottom - first.getBoundingClientRect().top + 12;
  for (const [index, element] of parts.entries()) {
    element.textContent = texts[index] ?? '';
  }
  end.hidden = wasHidden;
  end.style.visibility = '';
  return footer;
}

function fitSentence(end: HTMLElement, sentence: HTMLElement, hasParents: boolean): void {
  const { style } = sentence;
  style.fontSize = '';
  if (!hasParents) {
    style.whiteSpace = '';
    return;
  }
  const size = numberFrom(getComputedStyle(sentence).fontSize.replace('px', ''));
  style.whiteSpace = 'nowrap';
  style.maxWidth = 'none';
  const fit = Math.min(1, end.clientWidth / Math.max(1, sentence.scrollWidth));
  if (fit < 1) {
    const fitted = Math.floor(size * fit * 10) / 10 - 0.3;
    style.fontSize = `${String(Math.max(SMALLEST_SENTENCE_IN_PIXELS, fitted))}px`;
  }
  if (sentence.scrollWidth > end.clientWidth + 1) {
    style.whiteSpace = '';
  }
}
