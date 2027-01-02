import type { ReactNode } from 'react';
import { div as MovingCaption, p as MovingHint } from 'motion/react-m';
import { Pressable } from '#source/client/design-system/button';
import { gentleEasing, smoothEasing } from '#source/client/design-system/easing';
import '#source/client/design-system/scene-canvas.css';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { useMotionReduced } from '#source/client/design-system/use-screen';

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
      <Words className="scene-caption-title" tag={WordsTag.NAME}>
        {title}
      </Words>
      <span className="scene-caption-detail">{detail}</span>
      <div className="scene-caption-actions">
        <Pressable
          className="scene-button scene-caption-button"
          onPress={() => secondary.onPress()}
        >
          {secondary.label}
        </Pressable>
        <Pressable
          className="main-action scene-button scene-caption-button"
          onPress={() => primary.onPress()}
        >
          {primary.label}
        </Pressable>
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
