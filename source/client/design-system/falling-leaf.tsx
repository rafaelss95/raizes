import type { ReactNode } from 'react';
import { span as MovingLeaf } from 'motion/react-m';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { droppingEasing, seenSteps, seenTimes } from '#source/client/design-system/easing';
import { SPRIG_LEAF_PATH } from '#source/client/design-system/sprig-shapes';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/falling-leaf.css';

const SHOWER_IN_MILLISECONDS = 6000;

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

export function LeafShower({ leaves }: LeafShowerProps): ReactNode {
  const isStill = useMotionReduced();
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsOver(true), SHOWER_IN_MILLISECONDS);
    return (): void => clearTimeout(timer);
  }, []);
  return isStill || isOver ? null : <Shower leaves={leaves} />;
}

function DroppingLeaf({ height, leaf }: DroppingLeafProps): ReactNode {
  const { angle, color, delay, drift, duration, left } = leaf;
  const reference = useStyleProperties<HTMLSpanElement>({ color, left });
  const start = 'translate(0px, -30px) rotate(0deg)';
  const end = `translate(${String(drift)}px, ${String(height)}px) rotate(${String(angle)}deg)`;
  return (
    <MovingLeaf
      animate={{ opacity: seenSteps, transform: [start, end] }}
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

function Shower({ leaves }: LeafShowerProps): ReactNode {
  const place = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useLayoutEffect(() => setHeight(place.current?.clientHeight ?? 0), []);
  return (
    <div aria-hidden="true" className="leaf-shower" data-part="leaf-shower" ref={place}>
      {height == null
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

type LeafShowerProps = { leaves: ReadonlyArray<ShowerLeaf> };

type ShowerLeaf = {
  angle: number;
  color: string;
  delay: number;
  drift: number;
  duration: number;
  left: string;
};
