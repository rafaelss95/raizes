import { useEffectEvent, useLayoutEffect, useState } from 'react';
import type { SentenceFit } from '#source/client/design-system/film-ending';
import type { FilmParts, MeasuredFilm } from '#source/client/features/opening/film-parts';
import type { OpeningMeasure } from '#source/client/features/opening/opening-rehearsal';
import type { OpeningNarration } from '#source/client/scenes/opening/opening-narration';
import { FilmStage } from '#source/client/design-system/film-ending';
import { useFrames } from '#source/client/design-system/use-frames';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { drawnNarration } from '#source/client/features/opening/film-parts';
import { useMeasuredFilm } from '#source/client/features/opening/use-measured-film';
import { FilmClock, MarkMoment } from '#source/client/scenes/opening/film-clock';
import { balancedSentence } from '#source/client/scenes/opening/opening-measure';
import { isSameNarration, narrationAtStart } from '#source/client/scenes/opening/opening-narration';
import { OpeningBeginning } from '#source/client/scenes/opening/shown-opening';

const STILL_TIME_AFTER_ARRIVAL_IN_SECONDS = 3;

export function useOpeningFilm({ beginning, id, parts }: FilmStart): OpeningFilm {
  const isStill = useMotionReduced();
  const [clock] = useState(() => new FilmClock());
  const [narration, setNarration] = useState(narrationAtStart);
  const [mark, setMark] = useState(firstMarkMoment(beginning, isStill));
  const isMarkShown = mark !== MarkMoment.GONE;
  const isHeld = mark === MarkMoment.DRAWING;
  const { film, handleMeasure, isMeasuring } = useMeasuredFilm({ id, isHeld, parts });
  const showFrame = (): void => {
    if (film != null) {
      const next = drawnNarration(parts, film, clock);
      setNarration((current) => (isSameNarration(current, next) ? current : next));
    }
  };
  const goToEnd = (measured: MeasuredFilm): void => {
    clock.goTo(measured.scene.arrival + STILL_TIME_AFTER_ARRIVAL_IN_SECONDS);
    showFrame();
  };
  const handleNewFilm = useEffectEvent(() => {
    if (film != null && !isMarkShown && (isStill || clock.elapsed === 0)) {
      goToEnd(film);
    }
  });
  const handleSkip = (): void => {
    setMark(MarkMoment.GONE);
    if (film != null && narration.stage !== FilmStage.READY) {
      goToEnd(film);
    }
  };
  useLayoutEffect(() => handleNewFilm(), [film]);
  useFrames((now) => {
    const moment = isMarkShown ? clock.markMoment(now, mark) : mark;
    setMark(moment);
    if (moment === MarkMoment.GONE && film != null && !isStill) {
      clock.advance(now);
      showFrame();
    }
  });
  return {
    depth: film?.scene.depth ?? 0,
    fit: film?.fit ?? balancedSentence,
    handleMeasure,
    handleSkip,
    isMarkShown,
    isMeasuring,
    narration,
  };
}

function firstMarkMoment(beginning: OpeningBeginning, isStill: boolean): MarkMoment {
  return beginning === OpeningBeginning.FILM && !isStill ? MarkMoment.DRAWING : MarkMoment.GONE;
}

type FilmStart = { beginning: OpeningBeginning; id: string; parts: FilmParts };

type OpeningFilm = {
  depth: number;
  fit: SentenceFit;
  handleMeasure: (measure: OpeningMeasure) => void;
  handleSkip: () => void;
  isMarkShown: boolean;
  isMeasuring: boolean;
  narration: OpeningNarration;
};
