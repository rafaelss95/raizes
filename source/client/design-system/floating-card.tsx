import type { ReactNode } from 'react';
import { aside as Moving } from 'motion/react-m';
import { smoothEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/floating-card.css';

const PLACE = 'translate(-50%, 0rem)';
const START_PLACE = 'translate(-50%, 1rem)';
const rise = { duration: 0.4, ease: smoothEasing } as const;

export function FloatingCard(props: FloatingCardProps): ReactNode {
  return (
    <Moving
      animate={{ opacity: 1, transform: PLACE }}
      aria-label={props.label}
      className="floating-card"
      initial={useMotionReduced() ? false : { opacity: 0, transform: START_PLACE }}
      transition={rise}
    >
      <div className="floating-card-head">
        {props.picture}
        <div>{props.children}</div>
      </div>
      {props.foot}
    </Moving>
  );
}

type FloatingCardProps = {
  children: ReactNode;
  foot: ReactNode;
  label: string;
  picture: ReactNode;
};
