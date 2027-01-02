import type { ReactNode } from 'react';
import { button as MovingButton, span as MovingSpan } from 'motion/react-m';
import { useRef } from 'react';
import { RowFace } from '#source/client/design-system/date-faces';
import { bounceScales, bounceTimes, smoothEasing } from '#source/client/design-system/easing';
import { useEntrance } from '#source/client/design-system/entrance';
import { Unfolding } from '#source/client/design-system/unfolding';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/date-item.css';

const bounce = {
  rest: { scale: bounceScales },
  transition: { duration: 0.48, ease: smoothEasing, times: bounceTimes },
};

export function AddingRow(props: AddingRowProps): ReactNode {
  const { initial, rest, transition } = useEntrance(props.order);
  const isStill = useMotionReduced();
  const row = useRef<HTMLDivElement>(null);
  return (
    <div className="by-date" data-part="by-date" ref={row}>
      <MovingButton
        animate={rest}
        aria-expanded={props.isOpen}
        className="birthday"
        initial={initial}
        onClick={props.onToggle}
        transition={transition}
        type="button"
      >
        <RowFace
          day={<BouncingDay changeCount={props.changeCount}>{props.day}</BouncingDay>}
          name={props.name}
          note={props.note}
          portrait={props.portrait}
        >
          <span className="add-date">{props.action}</span>
        </RowFace>
      </MovingButton>
      <Unfolding
        isOpen={props.isOpen}
        onUnfold={() =>
          row.current?.scrollIntoView({ behavior: isStill ? 'auto' : 'smooth', block: 'nearest' })
        }
      >
        {props.children}
      </Unfolding>
    </div>
  );
}

function BouncingDay({ changeCount, children }: BouncingDayProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MovingSpan
      animate={changeCount === 0 || isStill ? { scale: 1 } : bounce.rest}
      className="day"
      initial={false}
      key={changeCount}
      transition={bounce.transition}
    >
      {children}
    </MovingSpan>
  );
}

type AddingRowProps = AddingRowState & AddingRowTexts;

type AddingRowState = {
  changeCount: number;
  children: ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  order: number;
};

type AddingRowTexts = {
  action: string;
  day: string;
  name: string;
  note: string;
  portrait: ReactNode;
};

type BouncingDayProps = { changeCount: number; children: ReactNode };
