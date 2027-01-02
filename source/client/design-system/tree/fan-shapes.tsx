import type { ReactNode } from 'react';
import { classNames } from '#source/client/design-system/class-names';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export enum SliceState {
  DIMMED = 'dimmed',
  LEFT_OUT = 'left-out',
  ON_THE_WAY = 'on-the-way',
}

export function FanCurvedWords(props: FanCurvedWordsProps): ReactNode {
  return (
    <>
      <defs>
        <path d={props.path} id={props.id} />
      </defs>
      <text fill={props.ink} fontSize={props.size} fontWeight={props.weight} textAnchor="middle">
        <textPath href={`#${props.id}`} startOffset="50%">
          {props.children}
        </textPath>
      </text>
    </>
  );
}

export function FanFrame({ children, height, size, width }: FanFrameProps): ReactNode {
  const frame = useStyleProperties<SVGSVGElement>({ height, width });
  return (
    <svg className="fan-drawing world-drawing" ref={frame} viewBox={`0 0 ${size}`}>
      {children}
    </svg>
  );
}

export function FanPlace({ children, place }: FanPlaceProps): ReactNode {
  return <g transform={place}>{children}</g>;
}

export function FanPerson(props: FanPersonProps): ReactNode {
  return (
    <g
      aria-label={props.label}
      className={classNames('sector', props.isSelected && 'selected')}
      data-id={props.id}
      role="button"
      tabIndex={0}
    >
      {props.children}
    </g>
  );
}

export function FanSlot({ children, label, name }: FanSlotProps): ReactNode {
  return (
    <g
      aria-label={label}
      className="empty-sector sector"
      data-suggest={name}
      role="button"
      tabIndex={0}
    >
      {children}
    </g>
  );
}

export function FanSliceFrame(props: FanSliceFrameProps): ReactNode {
  const slice = useStyleProperties<SVGGElement>({ 'transform-origin': props.origin });
  return (
    <g
      className={['fan-slice', ...props.states].join(' ')}
      data-angle={props.angle}
      data-index={props.index}
      data-quarters={props.quarters}
      data-ring={props.ring}
      ref={slice}
    >
      {props.children}
    </g>
  );
}

export function FanTitle({ children }: FanTitleProps): ReactNode {
  return <title>{children}</title>;
}

export function FanWords(props: FanWordsProps): ReactNode {
  return (
    <text
      fill={props.ink}
      fontSize={props.size}
      fontWeight={props.weight}
      textAnchor="middle"
      x={props.x}
      y={props.y}
    >
      {props.children}
    </text>
  );
}

export function HalfDisc({ path }: HalfDiscProps): ReactNode {
  return <path className="sector-shape" d={path} fill="var(--text)" />;
}

export function RingPiece({ ink, opacity, path }: RingPieceProps): ReactNode {
  return (
    <path
      className="sector-shape"
      d={path}
      fill={ink}
      fillOpacity={opacity}
      stroke="var(--paper)"
      strokeWidth="2"
    />
  );
}

export function RingEdge({ dashes, path }: RingEdgeProps): ReactNode {
  return (
    <path
      className="weak-link-arc"
      d={path}
      data-part="weak-link-arc"
      fill="none"
      stroke="var(--text)"
      strokeDasharray={dashes}
      strokeLinecap="round"
      strokeWidth="2"
    />
  );
}

type FanCurvedWordsDetails = { id: string; path: string };

type FanCurvedWordsProps = FanCurvedWordsDetails & FanWordsLook;

type FanFrameProps = { children: ReactNode; height: string; size: string; width: string };

type FanPersonProps = { children: ReactNode; id: string; isSelected: boolean; label: string };

type FanPlaceProps = { children: ReactNode; place: string };

type FanSliceFrameProps = {
  angle: string;
  children: ReactNode;
  index: number;
  origin: string;
  quarters: string;
  ring: number;
  states: ReadonlyArray<SliceState>;
};

type FanSlotProps = { children: ReactNode; label: string; name: string };

type FanTitleProps = { children: string };

type FanWordsDetails = { x?: number; y: number | string };

type FanWordsLook = { children: ReactNode; ink: string; size: number | string; weight: number };

type FanWordsProps = FanWordsDetails & FanWordsLook;

type HalfDiscProps = { path: string };

type RingEdgeProps = { dashes: string; path: string };

type RingPieceProps = { ink: string; opacity: number; path: string };
