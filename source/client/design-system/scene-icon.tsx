import type { ReactNode } from 'react';
import { iconPaths } from '#source/client/design-system/icon-paths';
import { LineDrawing } from '#source/client/design-system/line-drawing';

export enum SceneShape {
  BACK = 'back',
  CLOSE = 'close',
  FORWARD = 'forward',
  PAUSE = 'pause',
  PENCIL = 'pencil',
  PLAY = 'play',
  SPEAKER = 'speaker',
}

const shapePaths = {
  [SceneShape.BACK]: iconPaths.back,
  [SceneShape.CLOSE]: iconPaths.close,
  [SceneShape.FORWARD]: iconPaths.forward,
  [SceneShape.PAUSE]: 'M9 6v12M15 6v12',
  [SceneShape.PENCIL]: iconPaths.pencil,
  [SceneShape.PLAY]: 'M8 5.500l10.500 6.500L8 18.500z',
  [SceneShape.SPEAKER]:
    'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11',
} satisfies Record<SceneShape, string>;

export function SceneIcon(props: SceneIconProps): ReactNode {
  return <LineDrawing className="scene-icon" path={shapePaths[props.shape]} />;
}

type SceneIconProps = { shape: SceneShape };
