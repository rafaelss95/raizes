import type { ReactNode } from 'react';
import { AnimatePresence, domAnimation, LazyMotion } from 'motion/react';

export function MotionScope(props: MotionScopeProps): ReactNode {
  return (
    <MotionFeatures>
      <LeavingParts>{props.children}</LeavingParts>
    </MotionFeatures>
  );
}

export function LeavingParts(props: MotionScopeProps): ReactNode {
  return <AnimatePresence>{props.children}</AnimatePresence>;
}

export function MotionFeatures(props: MotionScopeProps): ReactNode {
  return (
    <LazyMotion features={domAnimation} strict>
      {props.children}
    </LazyMotion>
  );
}

type MotionScopeProps = { children: ReactNode };
