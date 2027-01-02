import type { ReactNode, Ref } from 'react';
import { useImperativeHandle, useLayoutEffect, useRef } from 'react';

export function Drawing({ className, draw, label = null, ref }: DrawingProps): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);
  useImperativeHandle<HTMLCanvasElement | null, HTMLCanvasElement | null>(
    ref,
    () => canvas.current,
    [],
  );
  useLayoutEffect(() => {
    if (canvas.current != null) {
      draw?.(canvas.current);
    }
  }, [draw]);
  return (
    <canvas
      aria-hidden={label == null}
      aria-label={label ?? undefined}
      className={className}
      height={0}
      ref={canvas}
      role={label == null ? undefined : 'img'}
      width={0}
    />
  );
}

export type Draw = (canvas: HTMLCanvasElement) => void;

type DrawingProps = {
  className: string;
  draw: Draw | null;
  label?: string | null;
  ref?: Ref<HTMLCanvasElement | null> | undefined;
};
