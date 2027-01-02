import type { ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';
import type { AreaMarker } from '#source/client/design-system/area-map';
import type { Draw } from '#source/client/design-system/drawing';
import '#source/client/design-system/book-film.css';

export function FilmScreen({ area, play }: FilmScreenProps): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    area(canvas.current);
    return (): void => area(null);
  }, [area]);
  useLayoutEffect(() => {
    if (canvas.current != null) {
      play?.(canvas.current);
    }
  }, [play]);
  return <canvas aria-hidden="true" className="book-film" height={0} ref={canvas} width={0} />;
}

type FilmScreenProps = { area: AreaMarker; play: Draw | null };
