import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';

export function FilmCorner({ children, onPress }: FilmCornerProps): ReactNode {
  return (
    <Pressable className="film-corner" onPress={onPress}>
      {children}
    </Pressable>
  );
}

type FilmCornerProps = { children: ReactNode; onPress: () => void };
