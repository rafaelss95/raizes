import type { ReactNode } from 'react';
import { button as MovingButton } from 'motion/react-m';
import { useEffect, useRef, useState } from 'react';
import { useEntrance } from '#source/client/design-system/entrance';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/date-item.css';

export enum DateItemLook {
  CARD = 'card',
  PORTRAIT = 'portrait',
  ROW = 'row',
}

export enum DateRing {
  DASHED = 'dashed',
  SOLID = 'solid',
}

const lookClasses = {
  [DateItemLook.CARD]: 'memory',
  [DateItemLook.PORTRAIT]: 'figure',
  [DateItemLook.ROW]: 'birthday',
} satisfies Record<DateItemLook, string>;

export function DateItem(props: DateItemProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const { initial, rest, transition } = useEntrance(props.order);
  const isStill = useMotionReduced();
  const item = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isOpen) {
      item.current?.scrollIntoView({ behavior: isStill ? 'auto' : 'smooth', block: 'nearest' });
    }
  }, [isOpen, isStill]);
  return (
    <div className="date-item" ref={item}>
      <MovingButton
        animate={rest}
        aria-expanded={isOpen}
        className={lookClasses[props.look]}
        data-menu-target={props.menuTarget}
        data-part={`date-${props.look}`}
        data-ring={props.ring}
        initial={initial}
        onClick={() => setIsOpen(!isOpen)}
        transition={transition}
        type="button"
      >
        {props.children}
      </MovingButton>
      {isOpen ? (
        <div className="date-details" data-part="date-details">
          {props.details}
        </div>
      ) : null}
    </div>
  );
}

type DateItemContent = { children: ReactNode; details: ReactNode; look: DateItemLook };

type DateItemPlace = { menuTarget: string; order: number; ring?: DateRing | undefined };

type DateItemProps = DateItemContent & DateItemPlace;
