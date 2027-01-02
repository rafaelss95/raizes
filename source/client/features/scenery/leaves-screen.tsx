import type { ReactNode } from 'react';
import { useStore } from '#source/client/app/use-store';
import { FallingLeaf, LeafShower } from '#source/client/design-system/falling-leaf';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { backgroundLeaves, forgetShower, leafShower } from '#source/client/motion/falling-leaves';

const leaves = backgroundLeaves();

export function LeavesScreen(): ReactNode {
  return (
    <>
      {leaves.map(({ color, delay, drift, duration, left }) => (
        <FallingLeaf
          color={color}
          delay={delay}
          drift={drift}
          duration={duration}
          key={left}
          left={left}
        />
      ))}
      <MotionScope>
        <DroppedLeaves />
      </MotionScope>
    </>
  );
}

function DroppedLeaves(): ReactNode {
  const shower = useStore(leafShower);
  return shower == null ? null : (
    <LeafShower
      key={shower.number}
      leaves={shower.leaves}
      onEnd={forgetShower}
      target={shower.target}
    />
  );
}
