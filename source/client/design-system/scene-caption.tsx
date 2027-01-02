import type { ReactNode } from 'react';
import { div as MovingCaption, p as MovingHint } from 'motion/react-m';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/scene-canvas.css';

export enum SceneLight {
  DAY = 'day',
  NIGHT = 'night',
}

const appearing = { duration: 0.42, ease: smoothEasing } as const;
const below = { opacity: 0, transform: 'translateY(16px)' } as const;
const placed = { opacity: 1, transform: 'translateY(0px)' } as const;
const still = { duration: 0 } as const;
const hintMoves = {
  duration: 0.6,
  ease: smoothEasing,
  opacity: { duration: 0.6, ease: gentleEasing },
} as const;
const hintHidden = { opacity: 0, transform: 'translateY(8px)' } as const;

export function SceneCaption(props: SceneCaptionProps): ReactNode {
  const { detail, secondary, title, primary } = props;
  const isStill = useMotionReduced();
  return (
    <MovingCaption
      animate={placed}
      className="scene-caption"
      data-part="scene-caption"
      initial={isStill ? false : below}
      transition={appearing}
    >
      <b className="scene-caption-title">{title}</b>
      <span className="scene-caption-detail">{detail}</span>
      <div className="scene-caption-actions">
        <button
          className="scene-button scene-caption-button"
          onClick={() => secondary.onPress()}
          type="button"
        >
          {secondary.label}
        </button>
        <button
          className="main-action scene-button scene-caption-button"
          onClick={() => primary.onPress()}
          type="button"
        >
          {primary.label}
        </button>
      </div>
    </MovingCaption>
  );
}

export function SceneHint({ children, isShown, light }: SceneHintProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MovingHint
      animate={isShown ? placed : hintHidden}
      className="scene-hint"
      data-light={light}
      initial={false}
      transition={isStill ? still : hintMoves}
    >
      {children}
    </MovingHint>
  );
}

type CaptionAction = { label: string; onPress: () => void };

type SceneCaptionProps = {
  detail: ReactNode;
  primary: CaptionAction;
  secondary: CaptionAction;
  title: string;
};

type SceneHintProps = { children: ReactNode; isShown: boolean; light: SceneLight };
