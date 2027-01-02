import type { ReactNode } from 'react';
import { memo } from 'react';
import type { TrunkLook } from '#source/client/tree/canopy-scene';
import { TrunkDrawing } from '#source/client/design-system/tree/tree-drawing';
import { bezierPoints, ribbonPath } from '#source/client/motion/curves';
import { cardSize } from '#source/client/tree/canopy-measures';
import { originOf } from '#source/client/tree/transform-origin';
import { treeInks } from '#source/client/tree/tree-ink';

const roots = [
  { depth: 7, reach: -132, width: 8 },
  { depth: 8, reach: 124, width: 8 },
  { depth: 13, reach: -88, width: 7 },
  { depth: 14, reach: 80, width: 7 },
  { depth: 16, reach: -38, width: 6 },
  { depth: 17, reach: 33, width: 5 },
];
export const Trunk = memo(TrunkOfTree);

function TrunkOfTree({ look }: TrunkProps): ReactNode {
  const { groundY, root } = look;
  const { x } = root;
  const middle = root.y + cardSize.height;
  const top = root.y - 8;
  const rootPaths = roots.map(({ depth, reach, width }) => {
    const side = Math.sign(reach);
    const points = bezierPoints(
      [
        { x: x + side * 7, y: groundY - 24 },
        { x: x + side * (10 + Math.abs(reach) * 0.18), y: groundY - 4 },
        { x: x + reach * 0.6, y: groundY + depth * 0.25 },
        { x: x + reach, y: groundY + depth },
      ],
      16,
    );
    return ribbonPath(points, width, 0.8);
  });
  const bark = `M ${x - 9} ${top} L ${x + 9} ${top} C ${x + 9} ${middle}, ${x + 8} ${groundY - 40}, ${x + 19} ${groundY} L ${x - 20} ${groundY} C ${x - 8} ${groundY - 38}, ${x - 11} ${middle}, ${x - 9} ${top} Z`;
  const grooves = `M ${x - 4} ${middle + 4} C ${x - 5} ${groundY - 40} ${x - 5} ${groundY - 22} ${x - 12} ${groundY - 2} M ${x + 1} ${middle + 10} C ${x} ${groundY - 36} ${x + 1} ${groundY - 18} ${x} ${groundY + 2} M ${x + 5} ${middle + 2} C ${x + 4} ${groundY - 40} ${x + 5} ${groundY - 20} ${x + 11} ${groundY - 2}`;
  return (
    <TrunkDrawing
      bark={bark}
      grooveInk={treeInks.groove}
      grooves={grooves}
      ink={treeInks.limb}
      origin={originOf({ x, y: groundY })}
      roots={rootPaths}
    />
  );
}

type TrunkProps = { look: TrunkLook };
