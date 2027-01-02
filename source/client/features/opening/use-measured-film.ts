import { useCallback, useEffect, useState } from 'react';
import type { FilmParts, MeasuredFilm } from '#source/client/features/opening/film-parts';
import type { OpeningMeasure } from '#source/client/features/opening/opening-rehearsal';
import { filmStage } from '#source/client/features/opening/film-parts';
import { SHARPEST } from '#source/client/scenes/opening/film-clock';
import { buildOpeningScene } from '#source/client/scenes/opening/opening-scene';

export function useMeasuredFilm(id: string, parts: FilmParts): FilmMeasuring {
  const [film, setFilm] = useState<MeasuredFilm | null>(null);
  const [isMeasuring, setIsMeasuring] = useState(true);
  const isMeasured = film != null;
  const handleMeasure = useCallback(
    ({ fit, footer }: OpeningMeasure): void => {
      const stage = filmStage(parts, footer, SHARPEST);
      setFilm(stage == null ? null : { fit, footer, scene: buildOpeningScene(id, stage) });
      setIsMeasuring(false);
    },
    [id, parts],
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
  return { film, handleMeasure, isMeasuring };
}

type FilmMeasuring = {
  film: MeasuredFilm | null;
  handleMeasure: (measure: OpeningMeasure) => void;
  isMeasuring: boolean;
};
