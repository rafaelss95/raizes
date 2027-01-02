import type { ReactNode } from 'react';
import { span as MovingLeaf } from 'motion/react-m';
import { useEffect, useEffectEvent, useRef } from 'react';
import { createPortal } from 'react-dom';
import { droppingEasing, seenTimes } from '#source/client/design-system/easing';
import { SPRIG_LEAF_PATH } from '#source/client/design-system/sprig-shapes';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { useElementSize } from '#source/client/design-system/use-element-size';
import '#source/client/design-system/falling-leaf.css';

const SHOWER_IN_MILLISECONDS = 6000;
const seen = { opacity: [0, 1, 1, 0] };

export function FallingLeaf(props: FallingLeafProps): ReactNode {
  const { color, delay, drift, duration, left } = props;
  const reference = useStyleProperties<HTMLSpanElement>({
    '--delay': delay,
    '--drift': drift,
    '--duration': duration,
    '--left': left,
    color,
  });
  return (
    <span className="falling-leaf" data-part="falling-leaf" ref={reference}>
      <LeafDrawing />
    </span>
  );
}

export function LeafShower({ leaves, onEnd, target }: LeafShowerProps): ReactNode {
  return createPortal(<Shower leaves={leaves} onEnd={onEnd} />, target);
}

function DroppingLeaf({ height, leaf }: DroppingLeafProps): ReactNode {
  const { angle, color, delay, drift, duration, left } = leaf;
  const reference = useStyleProperties<HTMLSpanElement>({ color, left });
  const start = 'translate(0px, -30px) rotate(0deg)';
  const end = `translate(${String(drift)}px, ${String(height)}px) rotate(${String(angle)}deg)`;
  return (
    <MovingLeaf
      animate={{ ...seen, transform: [start, end] }}
      className="shower-leaf"
      data-part="shower-leaf"
      initial={{ opacity: 0, transform: start }}
      ref={reference}
      transition={{
        delay,
        duration,
        ease: droppingEasing,
        opacity: { delay, duration, ease: 'linear', times: seenTimes },
      }}
    >
      <LeafDrawing />
    </MovingLeaf>
  );
}

function LeafDrawing(): ReactNode {
  return (
    <svg aria-hidden="true" className="leaf-drawing" height="12" viewBox="0 -6 16 12" width="16">
      <path d={SPRIG_LEAF_PATH} />
    </svg>
  );
}

function Shower({ leaves, onEnd }: ShowerProps): ReactNode {
  const place = useRef<HTMLDivElement>(null);
  const { height } = useElementSize(place);
  const handleEnd = useEffectEvent(onEnd);
  useEffect(() => {
    const timer = setTimeout(() => handleEnd(), SHOWER_IN_MILLISECONDS);
    return (): void => clearTimeout(timer);
  }, []);
  return (
    <div className="leaf-shower" data-part="leaf-shower" ref={place}>
      {height === 0
        ? null
        : leaves.map((leaf) => (
            <DroppingLeaf height={height} key={`${leaf.left} ${String(leaf.delay)}`} leaf={leaf} />
          ))}
    </div>
  );
}

type DroppingLeafProps = { height: number; leaf: ShowerLeaf };

type FallingLeafProps = {
  color: string;
  delay: string;
  drift: string;
  duration: string;
  left: string;
};

type LeafShowerPlace = { target: Element };

type LeafShowerProps = LeafShowerPlace & ShowerProps;

type ShowerLeaf = {
  angle: number;
  color: string;
  delay: number;
  drift: number;
  duration: number;
  left: string;
};

type ShowerProps = { leaves: ReadonlyArray<ShowerLeaf>; onEnd: () => void };
