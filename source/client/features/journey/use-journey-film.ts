import type { RefObject } from 'react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { JourneyFilm } from '#source/client/scenes/journey/journey-film';
import { WindowName } from '#source/client/app/open-windows';
import { useOpenWindows } from '#source/client/app/use-page-state';
import { useElementSize } from '#source/client/design-system/use-element-size';
import { useFrames } from '#source/client/design-system/use-frames';
import { addCameraGestures } from '#source/client/scenes/camera/camera-gestures';

export function useJourneyFilm(film: JourneyFilm): JourneyParts {
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const isOpen = useOpenWindows().has(WindowName.JOURNEY);
  const size = useElementSize(canvas);
  useLayoutEffect(() => {
    if (canvas.current == null) {
      return;
    }
    film.open({ canvas: canvas.current, textHeight: () => text.current?.offsetHeight ?? 0 });
    listenToFingers(canvas.current, film);
    return (): void => film.close();
  }, [film]);
  useLayoutEffect(() => film.measure(), [film, size]);
  useEffect(() => {
    const listening = new AbortController();
    document.addEventListener('visibilitychange', () => film.restart(), {
      signal: listening.signal,
    });
    return (): void => listening.abort();
  }, [film]);
  useFrames((now) => {
    if (isOpen) {
      film.advance(now);
    }
  });
  return { canvas, text };
}

function listenToFingers(canvas: HTMLCanvasElement, film: JourneyFilm): void {
  addCameraGestures(canvas, {
    camera: () => film.camera,
    change: (camera) => film.moveTo(camera),
    limits: () => film.limits(),
    tap: (point) => {
      const placeId = film.placeAt(point);
      if (placeId != null) {
        film.choosePlace(placeId);
      }
    },
  });
}

type JourneyParts = {
  canvas: RefObject<HTMLCanvasElement | null>;
  text: RefObject<HTMLDivElement | null>;
};
