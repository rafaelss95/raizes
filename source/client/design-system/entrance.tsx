import type { ReactNode, RefObject } from 'react';
import { createContext, use, useEffect, useMemo, useRef } from 'react';
import { smoothEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const LAST_DELAY_IN_SECONDS = 0.52;
const STEP_IN_SECONDS = 0.045;
const start = { opacity: 0, transform: 'translateY(16px)' };
const rest = { opacity: 1, transform: 'translateY(0px)' };
const EntranceContext = createContext<RefObject<boolean>>({ current: false });

export function EntranceScope(props: EntranceScopeProps): ReactNode {
  const isStarting = useRef(true);
  useEffect(() => {
    isStarting.current = false;
  }, []);
  return <EntranceContext value={isStarting}>{props.children}</EntranceContext>;
}

export function useEntrance(order: number): Entrance {
  const isStarting = use(EntranceContext);
  const isStill = useMotionReduced();
  const isEntering = useMemo(() => isStarting.current, [isStarting]);
  return {
    initial: isEntering && !isStill ? start : false,
    rest,
    transition: {
      delay: Math.min(order * STEP_IN_SECONDS, LAST_DELAY_IN_SECONDS),
      duration: 0.48,
      ease: smoothEasing,
    },
  };
}

type Entrance = { initial: typeof start | false; rest: typeof rest; transition: EntranceTiming };

type EntranceScopeProps = { children: ReactNode };

type EntranceTiming = { delay: number; duration: number; ease: typeof smoothEasing };
