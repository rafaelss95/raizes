import type { RefObject } from 'react';
import { useMemo, useRef } from 'react';
import type { SentenceFit } from '#source/client/design-system/film-ending';
import type { Glow } from '#source/client/design-system/film-picture';
import type { FilmClock } from '#source/client/scenes/opening/film-clock';
import type { OpeningNarration } from '#source/client/scenes/opening/opening-narration';
import type { OpeningScene, OpeningStage } from '#source/client/scenes/opening/opening-types';
import { useGlow } from '#source/client/design-system/film-picture';
import { drawingScale } from '#source/client/scenes/camera/canvas-frame';
import { drawOpeningFrame } from '#source/client/scenes/opening/opening-drawing';
import { openingNarration } from '#source/client/scenes/opening/opening-narration';
import { openingGlowOpacity } from '#source/client/scenes/opening/opening-view';

const LARGEST_FOOTER = 0.6;

export function drawnNarration(
  parts: FilmParts,
  { footer, scene }: MeasuredFilm,
  { elapsed, sharpness }: FilmClock,
): OpeningNarration {
  const stage = filmStage(parts, footer, sharpness);
  if (stage != null) {
    drawOpeningFrame(scene, elapsed, stage);
  }
  parts.glow.set(openingGlowOpacity(scene, elapsed));
  return openingNarration(scene, elapsed);
}

export function filmStage(
  { canvas: { current: canvas }, opening: { current: opening } }: FilmParts,
  footer: number,
  sharpness: number,
): OpeningStage | null {
  if (canvas == null || opening == null) {
    return null;
  }
  const height = opening.clientHeight || innerHeight;
  return {
    canvas,
    footer: Math.min(footer, height * LARGEST_FOOTER),
    height,
    scale: drawingScale(sharpness),
    top: 58,
    width: opening.clientWidth || innerWidth,
  };
}

export function useFilmParts(): FilmParts {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useGlow();
  const opening = useRef<HTMLDivElement>(null);
  return useMemo(() => ({ canvas, glow, opening }), [canvas, glow, opening]);
}

export type FilmParts = {
  canvas: RefObject<HTMLCanvasElement | null>;
  glow: Glow;
  opening: RefObject<HTMLDivElement | null>;
};

export type MeasuredFilm = { fit: SentenceFit; footer: number; scene: OpeningScene };
