import type { MotionValue } from 'motion/react';
import type { ReactNode, RefObject } from 'react';
import { styleEffect, useMotionValue } from 'motion/react';
import { useEffect, useRef } from 'react';
import { AnimatedText } from '#source/client/design-system/animated-text';

export function FilmCaption({ text }: FilmCaptionProps): ReactNode {
  return (
    <p aria-live="polite" className="film-caption">
      <AnimatedText text={text} />
    </p>
  );
}

export function FilmPicture({ canvas, glow }: FilmPictureProps): ReactNode {
  const light = useRef<HTMLDivElement>(null);
  useEffect(
    () => (light.current == null ? undefined : styleEffect(light.current, { opacity: glow })),
    [glow],
  );
  return (
    <>
      <div className="film-glow" ref={light} />
      <canvas aria-hidden="true" className="film-canvas" ref={canvas} />
    </>
  );
}

export function FilmRehearsal({ children }: FilmRehearsalProps): ReactNode {
  return <div className="film-rehearsal">{children}</div>;
}

export function useGlow(): Glow {
  return useMotionValue(0);
}

type FilmCaptionProps = { text: string };

type FilmPictureProps = { canvas: RefObject<HTMLCanvasElement | null>; glow: Glow };

type FilmRehearsalProps = { children: ReactNode };

export type Glow = MotionValue<number>;
