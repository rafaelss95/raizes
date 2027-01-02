import type { ReactNode } from 'react';

export function FilmCorner({ children, onPress }: FilmCornerProps): ReactNode {
  return (
    <button className="film-corner" onClick={onPress} type="button">
      {children}
    </button>
  );
}

type FilmCornerProps = { children: ReactNode; onPress: () => void };
