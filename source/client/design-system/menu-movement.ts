import type { TargetAndTransition } from 'motion/react';
import { useReducedMotion } from 'motion/react';
import type { ScreenPoint } from '#source/client/design-system/point-menu-place';
import { springCurve } from '#source/client/motion/easing';

const entering = { duration: 0.3, ease: springCurve } as const;
const leaving = { duration: 0.15, ease: 'easeIn' } as const;
const still = { duration: 0 } as const;

export function useMenuMovement({ x, y }: ScreenPoint): MenuMovement {
  const isStill = useReducedMotion() === true;
  return {
    animate: {
      opacity: 1,
      originX: `${x}px`,
      originY: `${y}px`,
      scale: 1,
      transition: isStill ? still : { ...entering, originX: still, originY: still },
    },
    exit: { opacity: 0, scale: 0.94, transition: isStill ? still : leaving },
    initial: isStill ? false : { opacity: 0, scale: 0.72 },
  };
}

type MenuMovement = {
  animate: TargetAndTransition;
  exit: TargetAndTransition;
  initial: TargetAndTransition | false;
};
