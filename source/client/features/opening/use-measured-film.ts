import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SentenceFit } from '#source/client/design-system/film-ending';
import type { FilmParts, MeasuredFilm } from '#source/client/features/opening/film-parts';
import type { OpeningMeasure } from '#source/client/features/opening/opening-rehearsal';
import type { OpeningStage } from '#source/client/scenes/opening/opening-types';
import { filmStage } from '#source/client/features/opening/film-parts';
import { SHARPEST } from '#source/client/scenes/opening/film-clock';
import { buildOpeningScene } from '#source/client/scenes/opening/opening-scene';

export function useMeasuredFilm({ id, isHeld, parts }: FilmToMeasure): FilmMeasuring {
  const [place, setPlace] = useState<FilmPlace | null>(null);
  const [isMeasuring, setIsMeasuring] = useState(true);
  const isMeasured = place != null;
  const film = useMemo(() => {
    if (place == null) {
      return null;
    }
    const { fit, footer, stage } = place;
    return { fit, footer, scene: buildOpeningScene(id, stage) };
  }, [id, place]);
  const handleMeasure = useCallback(
    ({ fit, footer }: OpeningMeasure): void => {
      const stage = filmStage(parts, footer, SHARPEST);
      setPlace(stage == null ? null : { fit, footer, stage });
      setIsMeasuring(false);
    },
    [parts],
  );
  useEffect(() => {
    const { current: opening } = parts.opening;
    const observer = new ResizeObserver(() => setIsMeasuring(true));
    if (isMeasured && opening != null) {
      observer.observe(opening);
    }
    return (): void => {
      if (opening != null) {
        observer.unobserve(opening);
      }
    };
  }, [isMeasured, parts]);
  return { film, handleMeasure, isMeasuring: isMeasuring && !isHeld };
}

type FilmMeasuring = {
  film: MeasuredFilm | null;
  handleMeasure: (measure: OpeningMeasure) => void;
  isMeasuring: boolean;
};

type FilmPlace = { fit: SentenceFit; footer: number; stage: OpeningStage };

type FilmToMeasure = { id: string; isHeld: boolean; parts: FilmParts };
