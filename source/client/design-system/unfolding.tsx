import type { ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';
import { div as Moving } from 'motion/react-m';
import { smoothEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const folded = { height: 0, opacity: 0, overflow: 'hidden' };
const unfolded = { height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } };
const fold = { duration: 0.24, ease: 'easeInOut' } as const;
const still = { duration: 0 };
const unfold = { duration: 0.3, ease: smoothEasing } as const;

export function Unfolding(props: UnfoldingProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <AnimatePresence initial={false}>
      {props.isOpen ? (
        <Moving
          animate={unfolded}
          exit={{ ...folded, transition: isStill ? still : fold }}
          initial={isStill ? false : folded}
          key="content"
          onAnimationComplete={(target) => {
            if (target === unfolded) {
              props.onUnfold();
            }
          }}
          transition={unfold}
        >
          {props.children}
        </Moving>
      ) : null}
    </AnimatePresence>
  );
}

type UnfoldingProps = { children: ReactNode; isOpen: boolean; onUnfold: () => void };
