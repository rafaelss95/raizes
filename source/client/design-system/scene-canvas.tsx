import type { RootState } from '@react-three/fiber';
import type { ReactNode } from 'react';
import { createRoot, extend, useFrame } from '@react-three/fiber';
import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import { Mesh, Points } from 'three';
import { sceneRenderer } from '#source/client/design-system/scene-renderer';
import { useElementSize } from '#source/client/design-system/use-element-size';
import '#source/client/design-system/scene-canvas.css';

export enum SceneFrames {
  ALWAYS = 'always',
  ON_DEMAND = 'demand',
}

export function SceneCanvas(props: SceneCanvasProps): ReactNode {
  const { frames } = props;
  const place = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<OpenScene | null>(null);
  const size = useElementSize(place);
  const handleOpen = useEffectEvent((element: HTMLCanvasElement) => openedScene(element, props));
  const handleShape = useEffectEvent((shape: SceneShape) => scene.current?.show(shape));
  useLayoutEffect(() => {
    if (canvas.current == null) {
      return;
    }
    const opened = handleOpen(canvas.current);
    scene.current = opened;
    return (): void => opened.close();
  }, []);
  useLayoutEffect(() => {
    if (size.width > 0) {
      handleShape({ frames, size });
    }
  }, [frames, size]);
  return (
    <div className="scene-canvas" ref={place}>
      <canvas aria-hidden="true" className="scene-drawing" data-part="scene" ref={canvas} />
    </div>
  );
}

function FrameWatch({ onFrame, sharpness }: FrameWatchProps): ReactNode {
  useFrame(({ setDpr, viewport }: RootState) => {
    onFrame(performance.now());
    if (viewport.dpr !== sharpness()) {
      setDpr(sharpness());
    }
  });
  return null;
}

function openedScene(canvas: HTMLCanvasElement, props: SceneCanvasProps): OpenScene {
  const { children, onFail, onFrame, onReady, sharpness } = props;
  extend({ Mesh, Points });
  const root = createRoot(canvas);
  const show = async ({ frames, size }: SceneShape): Promise<void> => {
    try {
      await root.configure({
        dpr: sharpness(),
        flat: true,
        frameloop: frames,
        gl: () => sceneRenderer(canvas, onFail),
        linear: true,
        size: { height: size.height, left: 0, top: 0, width: size.width },
      });
      const store = root.render(
        <>
          {children}
          <FrameWatch onFrame={onFrame} sharpness={sharpness} />
        </>,
      );
      onReady(() => store.getState().invalidate());
    } catch {
      onFail();
    }
  };
  return {
    close: () => root.unmount(),
    show: (shape): void => {
      show(shape).catch(onFail);
    },
  };
}

type FrameWatchProps = { onFrame: (now: number) => void; sharpness: () => number };

type OpenScene = { close: () => void; show: (shape: SceneShape) => void };

type SceneCanvasProps = FrameWatchProps & SceneContent;

type SceneContent = {
  children: ReactNode;
  frames: SceneFrames;
  onFail: () => void;
  onReady: (redraw: () => void) => void;
};

type SceneShape = { frames: SceneFrames; size: SceneSize };

type SceneSize = { height: number; width: number };
