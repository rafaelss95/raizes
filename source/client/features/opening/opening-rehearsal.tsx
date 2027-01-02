import type { ReactNode, RefObject } from 'react';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { useEffect, useRef, useState } from 'react';
import type { SentenceFit } from '#source/client/design-system/film-ending';
import type { OpeningPath } from '#source/client/scenes/opening/opening-paths';
import { SentenceLines } from '#source/client/design-system/film-ending';
import { FilmRehearsal } from '#source/client/design-system/film-picture';
import { OpeningEnding } from '#source/client/features/opening/opening-ending';
import {
  firstSentenceFit,
  footerHeight,
  narrowerFit,
  sampleNarration,
} from '#source/client/scenes/opening/opening-measure';

const SENTENCE_SELECTOR = '[data-part="film-sentence"]';

export function OpeningRehearsal({
  id,
  onChoose,
  onMeasure,
  opening,
}: OpeningRehearsalProps): ReactNode {
  const end = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(() => firstSentenceFit(id));
  useEffect(() => {
    if (opening.current == null || end.current == null) {
      return;
    }
    const nextFit = tighterFit(end.current, fit);
    if (nextFit == null) {
      onMeasure({ fit, footer: footerHeight(opening.current, end.current) });
    } else {
      setFit(nextFit);
    }
  }, [fit, onMeasure, opening]);
  return (
    <FilmRehearsal>
      <OpeningEnding
        film={{ depth: 0, fit, narration: sampleNarration(id) }}
        id={id}
        key={`${fit.lines} ${String(fit.size)}`}
        onChoose={onChoose}
        reference={end}
      />
    </FilmRehearsal>
  );
}

function tighterFit(end: HTMLElement, { lines, size }: SentenceFit): SentenceFit | null {
  const sentence = end.querySelector(SENTENCE_SELECTOR);
  if (sentence == null || lines !== SentenceLines.ONE) {
    return null;
  }
  const { clientWidth: room } = end;
  const { scrollWidth: width } = sentence;
  if (size == null) {
    const fontSize = numberFrom(getComputedStyle(sentence).fontSize.replace('px', ''));
    return narrowerFit({ fontSize, room, width });
  }
  return width > room + 1 ? { lines: SentenceLines.WIDE, size } : null;
}

export type OpeningMeasure = { fit: SentenceFit; footer: number };

type OpeningRehearsalProps = {
  id: string;
  onChoose: (path: OpeningPath) => void;
  onMeasure: (measure: OpeningMeasure) => void;
  opening: RefObject<HTMLDivElement | null>;
};
