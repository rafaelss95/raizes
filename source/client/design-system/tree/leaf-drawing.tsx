import type { ReactNode } from 'react';
import { classNames } from '#source/client/design-system/class-names';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export const LEAF_ID = 'engraving-leaf';

export function LeafDefinition({ id }: LeafDefinitionProps): ReactNode {
  return (
    <defs>
      <g id={id}>
        <LeafFigure />
      </g>
    </defs>
  );
}

function LeafFigure(): ReactNode {
  return (
    <>
      <path d="M0 0 C 3.500 -4.600 10 -5.200 16 0 C 10 5.200 3.500 4.600 0 0 Z" />
      <path d="M1 0 H 13.500" fill="none" opacity=".7" stroke="var(--paper)" strokeWidth=".7" />
    </>
  );
}

export function LeafGroup({ children }: LeafGroupProps): ReactNode {
  return <g className="leaves">{children}</g>;
}

export function LeafShapes({ leaves }: LeafShapesProps): ReactNode {
  return leaves.map(({ ink, place }) => (
    <use fill={ink} href={`#${LEAF_ID}`} key={place} transform={place} />
  ));
}

export function LeafStem({ ink, path }: LeafStemProps): ReactNode {
  return <path d={path} fill="none" stroke={ink} strokeLinecap="round" strokeWidth="1.1" />;
}

export function LeafTileFrame({ children, isAway }: LeafTileFrameProps): ReactNode {
  return <g className={isAway ? 'away' : undefined}>{children}</g>;
}

export function MergedLeafShapes({ leaves, veins }: MergedLeafShapesProps): ReactNode {
  return (
    <>
      {leaves.map(({ ink, path }) => (
        <path d={path} fill={ink} key={ink} />
      ))}
      <path d={veins} fill="none" opacity=".7" stroke="var(--paper)" strokeWidth=".58" />
    </>
  );
}

export function SprayFrame(props: SprayFrameProps): ReactNode {
  const spray = useStyleProperties<SVGGElement>({ 'transform-origin': props.origin });
  return (
    <g
      className={classNames('spray', props.isAway && 'away')}
      data-seed={props.seed}
      data-tree-level={props.treeLevel}
      ref={spray}
    >
      {props.children}
    </g>
  );
}

type LeafDefinitionProps = { id: string };

type LeafGroupProps = { children: ReactNode };

type LeafShapesProps = { leaves: ReadonlyArray<PlacedLeaf> };

type LeafStemProps = { ink: string; path: string };

type LeafTileFrameDetails = { isAway: boolean };

type LeafTileFrameProps = LeafGroupProps & LeafTileFrameDetails;

type MergedLeaf = { ink: string; path: string };

type MergedLeafShapesProps = { leaves: ReadonlyArray<MergedLeaf>; veins: string };

type PlacedLeaf = { ink: string; place: string };

type SprayFrameDetails = { origin: string; seed: string; treeLevel: number };

type SprayFrameProps = LeafTileFrameProps & SprayFrameDetails;
