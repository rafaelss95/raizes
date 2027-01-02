import type { ReactNode } from 'react';
import { div as Moving } from 'motion/react-m';
import { useLayoutEffect, useRef, useState } from 'react';
import { fallingEasing, fallingFadeTimes } from '#source/client/design-system/easing';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const LEAF_PATH = 'M0 0C3.500-4.600 10-5.200 16 0 10 5.200 3.500 4.600 0 0Z';
const SHOWER_TIME = 6000;
const opacities = [0, 1, 1, 0];

export function LeafShower(props: LeafShowerProps): ReactNode {
  const isStill = useMotionReduced();
  const [height, setHeight] = useState<number | null>(null);
  const [isOver, setIsOver] = useState(false);
  const shower = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    setHeight(shower.current?.clientHeight ?? 0);
    const end = setTimeout(() => setIsOver(true), SHOWER_TIME);
    return (): void => clearTimeout(end);
  }, []);
  return isStill || isOver ? null : (
    <div aria-hidden="true" className="leaf-shower" data-part="leaf-shower" ref={shower}>
      {height == null
        ? null
        : props.leaves.map((leaf) => <FallingLeaf height={height} key={leaf.id} leaf={leaf} />)}
    </div>
  );
}

function FallingLeaf({ height, leaf }: FallingLeafProps): ReactNode {
  const { angle, color, delay, drift, duration, left } = leaf;
  const element = useStyleProperties<HTMLDivElement>({ color, left });
  return (
    <Moving
      animate={{
        opacity: opacities,
        transform: `translate(${String(drift)}px, ${String(height)}px) rotate(${String(angle)}deg)`,
      }}
      className="shower-leaf"
      initial={{ opacity: 0, transform: 'translate(0px, -30px) rotate(0deg)' }}
      ref={element}
      transition={{
        delay,
        duration,
        ease: fallingEasing,
        opacity: { delay, duration, ease: 'linear', times: fallingFadeTimes },
      }}
    >
      <svg className="leaf-drawing" height="12" viewBox="0 -6 16 12" width="16">
        <path d={LEAF_PATH} />
      </svg>
    </Moving>
  );
}

type FallingLeafProps = { height: number; leaf: ShowerLeaf };

type LeafFall = { angle: number; delay: number; drift: number; duration: number };

type LeafLook = { color: string; id: string; left: string };

type LeafShowerProps = { leaves: ReadonlyArray<ShowerLeaf> };

type ShowerLeaf = LeafFall & LeafLook;
