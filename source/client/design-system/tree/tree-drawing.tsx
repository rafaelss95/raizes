import type { ReactNode } from 'react';
import { classNames } from '#source/client/design-system/class-names';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export enum LineWeight {
  STRONG = '3',
  USUAL = '2',
}

export function BranchRibbon(props: BranchRibbonProps): ReactNode {
  const ribbon = useStyleProperties<SVGPathElement>({ 'transform-origin': props.origin });
  return (
    <path
      className={classNames('limb', props.isAway && 'away')}
      d={props.path}
      data-child={props.childName}
      data-parent={props.parentName}
      data-tree-level={props.treeLevel}
      fill={props.ink}
      opacity={props.opacity}
      ref={ribbon}
    />
  );
}

export function BranchGaps({ dashes, isAway, path, width }: BranchGapsProps): ReactNode {
  return (
    <path
      className={classNames('limb-gaps', isAway && 'away')}
      d={path}
      fill="none"
      stroke="var(--paper)"
      strokeDasharray={dashes}
      strokeWidth={width}
    />
  );
}

export function CoupleLine(props: CoupleLineProps): ReactNode {
  return (
    <path
      className={classNames('union-line', props.isAway && 'away')}
      d={props.path}
      data-level={props.level}
      data-link={props.link}
      data-spouse={props.treeLevel}
    />
  );
}

export function DashedLine({ ink, isAway, path, treeLevel }: TreeLine): ReactNode {
  return (
    <path
      className={awayClass(isAway)}
      d={path}
      data-spouse={treeLevel}
      fill="none"
      stroke={ink}
      strokeDasharray="3 5"
      strokeWidth="1.6"
    />
  );
}

export function GroupFrame(props: GroupFrameProps): ReactNode {
  return (
    <rect
      fill={props.fill}
      height={props.height}
      rx={props.radius}
      stroke={props.stroke}
      width={props.width}
      x={props.x}
      y={props.y}
    />
  );
}

export function KinLine(props: KinLineProps): ReactNode {
  return (
    <>
      <path className="kin-gap" d={props.gap} />
      <path
        className="kin-line"
        d={props.path}
        data-kin={props.kin}
        data-link={props.link}
        data-spouse={props.treeLevel}
      />
    </>
  );
}

export function ParentLine(props: ParentLineProps): ReactNode {
  return (
    <path
      className={awayClass(props.isAway)}
      d={props.path}
      data-child={props.childName}
      data-parent={props.parentName}
      data-stroke=""
      data-tree-level={props.treeLevel}
      fill="none"
      opacity={props.opacity}
      pathLength={props.dashes == null ? 1 : undefined}
      stroke={props.ink}
      strokeDasharray={props.dashes ?? undefined}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={props.weight}
    />
  );
}

export function StraightCoupleLine(props: StraightCoupleLineProps): ReactNode {
  return (
    <path
      className={awayClass(props.isAway)}
      d={props.path}
      data-link={props.link}
      data-spouse={props.treeLevel}
      stroke={props.ink}
      strokeWidth="2"
    />
  );
}

export function TrunkDrawing(props: TrunkDrawingProps): ReactNode {
  const trunk = useStyleProperties<SVGGElement>({ 'transform-origin': props.origin });
  return (
    <g className="trunk" ref={trunk}>
      {props.roots.map((path) => (
        <path d={path} fill={props.ink} key={path} />
      ))}
      <path d={props.bark} fill={props.ink} />
      <path
        d={props.grooves}
        fill="none"
        stroke={props.grooveInk}
        strokeLinecap="round"
        strokeWidth=".9"
      />
    </g>
  );
}

export function WorldDrawing({ children, height, size, width }: WorldDrawingProps): ReactNode {
  const drawing = useStyleProperties<SVGSVGElement>({ height, width });
  return (
    <svg aria-hidden="true" className="world-drawing" ref={drawing} viewBox={`0 0 ${size}`}>
      {children}
    </svg>
  );
}

function awayClass(isAway: boolean): string | undefined {
  return isAway ? 'away' : undefined;
}

type BranchGapsProps = { dashes: string; isAway: boolean; path: string; width: string };

type BranchRibbonDetails = { opacity: number; origin: string };

type BranchRibbonProps = BranchRibbonDetails & TreeLine & TreeLink;

type CoupleLineDetails = { level: string | undefined };

type CoupleLineProps = CoupleLineDetails & CouplePath;

type CouplePath = { isAway: boolean; link: string; path: string; treeLevel: number };

type GroupFrameProps = {
  fill: string;
  height: number;
  radius: number;
  stroke: string;
  width: number;
  x: number;
  y: number;
};

type KinLineProps = { gap: string; kin: string; link: string; path: string; treeLevel: number };

type ParentLineDetails = { dashes: string | null; opacity: number; weight: LineWeight };

type ParentLineProps = ParentLineDetails & TreeLine & TreeLink;

type StraightCoupleLineDetails = { ink: string };

type StraightCoupleLineProps = CouplePath & StraightCoupleLineDetails;

type TreeLine = { ink: string; isAway: boolean; path: string; treeLevel: number };

type TreeLink = { childName: string | undefined; parentName: string | undefined };

type TrunkDrawingProps = {
  bark: string;
  grooveInk: string;
  grooves: string;
  ink: string;
  origin: string;
  roots: ReadonlyArray<string>;
};

type WorldDrawingProps = { children: ReactNode; height: string; size: string; width: string };
