import type { ReactNode } from 'react';
import { g as MovingGroup } from 'motion/react-m';
import { springEasing } from '#source/client/design-system/easing';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const DEGREES_PER_RADIAN = 57.2958;
const FOLIAGE_WAVE = 9;
const LEAF_DIGITS = 2;
const LEAF_ID = 'timeline-leaf';
const foliageDelays = { level: 0.09, start: 0.52, wave: 0.034 };
const limbDelays = { level: 0.13, start: 0.12 };
const hidden = { opacity: 0 };
const shown = { opacity: 1 };
const closed = { opacity: 0, scale: 0.2 };
const unfolded = { opacity: 1, scale: 1 };

export function TimelineTree({ space, tree }: TimelineTreeProps): ReactNode {
  const { sprays, height, ink, limbs, roots, trunk, width } = tree;
  const ground = useStyleProperties<HTMLDivElement>({ height: `${String(space)}px` });
  return (
    <div className="timeline-tree" data-part="timeline-tree" ref={ground}>
      <svg aria-hidden="true" className="timeline-tree-drawing" height={height} width={width}>
        <LeafShape />
        <g data-part="wood" fill={ink}>
          <path d={trunk} />
          {limbs.map(({ level, path }) => (
            <Limb key={level} level={level} path={path} />
          ))}
          <path d={roots} />
        </g>
        {sprays.map((spray, index) => (
          <Foliage index={index} ink={ink} key={spray.name} spray={spray} />
        ))}
      </svg>
    </div>
  );
}

function Foliage({ index, ink, spray }: FoliageProps): ReactNode {
  const isStill = useMotionReduced();
  const { leaves, level, stem, x, y } = spray;
  return (
    <MovingGroup
      animate={unfolded}
      data-part="foliage"
      initial={isStill ? false : closed}
      transition={{
        delay:
          foliageDelays.start +
          level * foliageDelays.level +
          (index % FOLIAGE_WAVE) * foliageDelays.wave,
        duration: 0.62,
        ease: springEasing,
      }}
    >
      <circle cx={x} cy={y} fill="none" r="80" />
      <path d={stem} fill="none" stroke={ink} strokeLinecap="round" strokeWidth="1.1" />
      {leaves.map((leaf) => (
        <use
          fill={leaf.ink}
          href={`#${LEAF_ID}`}
          key={`${String(leaf.x)} ${String(leaf.y)}`}
          transform={leafPlace(leaf)}
        />
      ))}
    </MovingGroup>
  );
}

function LeafShape(): ReactNode {
  return (
    <defs>
      <g id={LEAF_ID}>
        <path d="M0 0 C 3.500 -4.600 10 -5.200 16 0 C 10 5.200 3.500 4.600 0 0 Z" />
        <path d="M1 0 H 13.500" fill="none" opacity=".7" stroke="var(--paper)" strokeWidth=".7" />
      </g>
    </defs>
  );
}

function Limb({ level, path }: TreeLimbs): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MovingGroup
      animate={shown}
      initial={isStill ? false : hidden}
      transition={{
        delay: limbDelays.start + level * limbDelays.level,
        duration: 0.3,
        ease: 'easeOut',
      }}
    >
      <path d={path} />
    </MovingGroup>
  );
}

function leafPlace({ direction, size, x, y }: TreeLeaf): string {
  const turn = (direction * DEGREES_PER_RADIAN).toFixed(0);
  const place = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})`;
  return `${place} scale(${size.toFixed(LEAF_DIGITS)})`;
}

type FoliageProps = { index: number; ink: string; spray: TreeSpray };

type TimelineTreeProps = { space: number; tree: TreeShapes };

type TreeLeaf = { direction: number; ink: string; size: number; x: number; y: number };

type TreeLimbs = { level: number; path: string };

type TreeParts = {
  ink: string;
  limbs: ReadonlyArray<TreeLimbs>;
  roots: string;
  sprays: ReadonlyArray<TreeSpray>;
  trunk: string;
};

export type TreeShapes = TreeParts & TreeSize;

type TreeSize = { height: number; width: number };

type TreeSpray = {
  leaves: ReadonlyArray<TreeLeaf>;
  level: number;
  name: string;
  stem: string;
  x: number;
  y: number;
};
