import type { ReactNode } from 'react';
import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import '#source/client/design-system/scene-canvas.css';

export function SceneNames({ onReady }: SceneNamesProps): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handleReady = useEffectEvent((element: HTMLCanvasElement) => onReady(element));
  useLayoutEffect(() => {
    if (canvas.current != null) {
      handleReady(canvas.current);
    }
  }, []);
  return <canvas aria-hidden="true" className="scene-names" data-part="scene-names" ref={canvas} />;
}

type SceneNamesProps = { onReady: (canvas: HTMLCanvasElement) => void };
