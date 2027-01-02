import type { ReactNode } from 'react';
import '#source/client/design-system/journey.css';
import { Pressable } from '#source/client/design-system/button';

export function SceneSkip({ children, onPress }: SceneSkipProps): ReactNode {
  return (
    <Pressable className="journey-skip scene-button" onPress={onPress}>
      {children}
    </Pressable>
  );
}

type SceneSkipProps = { children: ReactNode; onPress: () => void };
