import type { ReactNode } from 'react';
import { FallingLeaf } from '#source/client/design-system/falling-leaf';
import { backgroundLeaves } from '#source/client/motion/falling-leaves';

const leaves = backgroundLeaves();

export function LeavesScreen(): ReactNode {
  return leaves.map(({ color, delay, drift, duration, left }) => (
    <FallingLeaf
      color={color}
      delay={delay}
      drift={drift}
      duration={duration}
      key={left}
      left={left}
    />
  ));
}
