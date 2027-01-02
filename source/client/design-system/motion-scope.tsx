import type { ReactNode } from 'react';
import { AnimatePresence, domAnimation, LazyMotion } from 'motion/react';

export function MotionScope(props: MotionScopeProps): ReactNode {
  return (
    <LazyMotion features={domAnimation} strict>
      <AnimatePresence>{props.children}</AnimatePresence>
    </LazyMotion>
  );
}

type MotionScopeProps = { children: ReactNode };
