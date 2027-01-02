import type { ReactNode } from 'react';
import { memo } from 'react';
import type { LimbLook } from '#source/client/tree/canopy-scene';
import type { LinkLineLook } from '#source/client/tree/link-lines';
import type { Nearness } from '#source/client/tree/scene-part';
import {
  BranchGaps,
  BranchRibbon,
  DashedLine,
  LineWeight,
  ParentLine,
} from '#source/client/design-system/tree/tree-drawing';
import { ribbonPath } from '#source/client/motion/curves';
import { limbGaps, lineDashes } from '#source/client/tree/level-dashes';
import { LineKind } from '#source/client/tree/link-lines';
import { isAway } from '#source/client/tree/scene-part';
import { originOf } from '#source/client/tree/transform-origin';
import { lineInks, treeInks } from '#source/client/tree/tree-ink';
import { LimbLight } from '#source/client/tree/world-look';

const ACCENT = 'var(--accent)';
const fillOpacities = {
  [LimbLight.DIMMED]: 0.2,
  [LimbLight.LIT]: 1,
  [LimbLight.RESTING]: 1,
} satisfies Record<LimbLight, number>;
const lineWeights = {
  [LimbLight.DIMMED]: LineWeight.USUAL,
  [LimbLight.LIT]: LineWeight.STRONG,
  [LimbLight.RESTING]: LineWeight.USUAL,
} satisfies Record<LimbLight, LineWeight>;
const strokeOpacities = {
  [LimbLight.DIMMED]: 0.2,
  [LimbLight.LIT]: 1,
  [LimbLight.RESTING]: 0.85,
} satisfies Record<LimbLight, number>;
export const LimbPath = memo(PathOfLimb);
export const LinkLine = memo(LineOfLink);

function inkOf(light: LimbLight, resting: string): string {
  switch (light) {
    case LimbLight.DIMMED:
      return resting;
    case LimbLight.LIT:
      return ACCENT;
    case LimbLight.RESTING:
      return resting;
  }
}

function LineOfLink({ light, look, nearness }: LinkLineProps): ReactNode {
  const { childId, kind, level, line, parentId, weakLevel } = look;
  switch (kind) {
    case LineKind.LINK:
      return (
        <ParentLine
          childName={childId}
          dashes={weakLevel == null ? null : lineDashes[weakLevel]}
          ink={inkOf(light, lineInks.line)}
          isAway={isAway(nearness)}
          opacity={strokeOpacities[light]}
          parentName={parentId}
          path={line}
          treeLevel={level}
          weight={lineWeights[light]}
        />
      );
    case LineKind.VACANCY:
      return (
        <DashedLine ink={lineInks.faint} isAway={isAway(nearness)} path={line} treeLevel={level} />
      );
  }
}

function PathOfLimb({ light, look, nearness }: LimbPathProps): ReactNode {
  const { level, limb, weakLevel } = look;
  const { childId, endWidth, parentId, points, startWidth } = limb;
  const [start = { x: 0, y: 0 }] = points;
  const lineParts = points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`);
  return (
    <>
      <BranchRibbon
        childName={childId}
        ink={inkOf(light, treeInks.limb)}
        isAway={isAway(nearness)}
        opacity={fillOpacities[light]}
        origin={originOf(start)}
        parentName={parentId}
        path={ribbonPath(points, Math.max(1.8, startWidth * 0.58), Math.max(1.4, endWidth * 0.5))}
        treeLevel={level}
      />
      {weakLevel == null ? null : (
        <BranchGaps
          dashes={limbGaps[weakLevel]}
          isAway={isAway(nearness)}
          path={`M ${lineParts.join(' L ')}`}
          width={Math.max(3, startWidth * 0.58 + 1).toFixed(1)}
        />
      )}
    </>
  );
}

type LimbPathProps = { light: LimbLight; look: LimbLook; nearness: Nearness };

type LinkLineProps = { light: LimbLight; look: LinkLineLook; nearness: Nearness };
