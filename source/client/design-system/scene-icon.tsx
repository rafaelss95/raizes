import type { ReactNode } from 'react';

export enum SceneShape {
  BACK = 'M15 5l-7 7 7 7',
  CLOSE = 'M6 6l12 12M18 6L6 18',
  FORWARD = 'M9 5l7 7-7 7',
  PAUSE = 'M9 6v12M15 6v12',
  PENCIL = 'M4 20l1.100-4.300L16.300 4.500a2.200 2.200 0 0 1 3.200 3.200L8.300 18.900z',
  PLAY = 'M8 5.500l10.500 6.500L8 18.500z',
  SPEAKER = 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11',
}

export function SceneIcon(props: SceneIconProps): ReactNode {
  return (
    <svg aria-hidden="true" className="scene-icon" viewBox="0 0 24 24">
      <path d={props.shape} />
    </svg>
  );
}

type SceneIconProps = { shape: SceneShape };
