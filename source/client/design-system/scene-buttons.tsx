import type { ReactNode } from 'react';
import '#source/client/design-system/journey.css';

export function SceneClose({ label, onPress }: SceneCloseProps): ReactNode {
  return (
    <button
      aria-label={label}
      className="round scene-button"
      data-label={label}
      onClick={onPress}
      type="button"
    >
      <svg aria-hidden="true" className="scene-icon" viewBox="0 0 24 24">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

export function SceneSkip({ children, onPress }: SceneSkipProps): ReactNode {
  return (
    <button className="journey-skip scene-button" onClick={onPress} type="button">
      {children}
    </button>
  );
}

type SceneCloseProps = { label: string; onPress: () => void };

type SceneSkipProps = { children: ReactNode; onPress: () => void };
