import type { ReactNode } from 'react';
import { useTransform } from 'motion/react';
import { rect as MovingRect } from 'motion/react-m';
import { memo, useId } from 'react';
import type { MovingNumber } from '#source/client/design-system/use-number';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { useSeen } from '#source/client/design-system/use-number';

export enum MarkShape {
  DROP = 'drop',
  LEAF = 'leaf',
  LINKS = 'links',
  RING = 'ring',
}

const markDrawings = {
  [MarkShape.DROP]: (
    <path d="M0 -6.500C3.500 -2 4.800 .3 4.800 2.400A4.800 4.800 0 0 1 -4.800 2.400C-4.800 .3 -3.500 -2 0 -6.500Z" />
  ),
  [MarkShape.LEAF]: <path d="M-7 4C-7 -3 -1 -7 7 -6.500C7.500 1.500 3.500 7 -3 6.500Z" />,
  [MarkShape.LINKS]: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="-3.200" cy="0" r="4.600" />
      <circle cx="3.200" cy="0" r="4.600" />
    </g>
  ),
  [MarkShape.RING]: <circle fill="var(--paper)" r="4.600" stroke="currentColor" strokeWidth="2" />,
} satisfies Record<MarkShape, ReactNode>;
const Mark = memo(MarkDrawing);
const Stretch = memo(StretchDrawing);

export function TimelineRoot({ ink, stretches, visibleUntil, width }: RootProps): ReactNode {
  return (
    <div aria-hidden="true" className="timeline-root" data-part="timeline-root">
      {stretches.map((stretch) => (
        <Stretch
          ink={ink}
          key={stretch.top}
          stretch={stretch}
          visibleUntil={visibleUntil}
          width={width}
        />
      ))}
    </div>
  );
}

function StretchDrawing({ ink, stretch, visibleUntil, width }: StretchProps): ReactNode {
  const { height, marks, path, top } = stretch;
  const clip = useId();
  const place = useStyleProperties<HTMLDivElement>({ top: `${String(top)}px` });
  const reached = useTransform(visibleUntil, (until) =>
    Math.max(0, Math.min(height, Math.round(until) - top)),
  );
  const seenCount = useSeen(visibleUntil, (until) => seenCountAt(stretch, until));
  return (
    <div className="timeline-stretch" data-part="timeline-stretch" ref={place}>
      <svg height={height} width={width}>
        <clipPath id={clip}>
          <MovingRect height={reached} width={width} />
        </clipPath>
        <path d={path} fill={ink} opacity=".2" />
        <g clipPath={`url(#${clip})`} fill={ink}>
          <path d={path} />
        </g>
        {marks.map((mark, index) => (
          <Mark isSeen={index < seenCount} key={mark.y} mark={mark} />
        ))}
      </svg>
    </div>
  );
}

function MarkDrawing({ isSeen, mark: { color, shape, x, y } }: MarkProps): ReactNode {
  return (
    <g
      className="timeline-mark"
      color={color}
      data-part="timeline-mark"
      data-seen={isSeen}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
    >
      <circle className="mark-ground" fill="var(--paper)" r="11" />
      <g className="mark-drawing" fill="currentColor">
        {markDrawings[shape]}
      </g>
    </g>
  );
}

function seenCountAt({ height, marks, top }: RootStretch, until: number): number {
  const reached = until - top;
  if (reached >= height) {
    return marks.length;
  }
  return reached <= 0 ? 0 : marks.filter(({ y }) => y <= reached).length;
}

type MarkPlace = { x: number; y: number };

type MarkProps = { isSeen: boolean; mark: RootMark };

type MarkSign = { color: string; shape: MarkShape };

type RootMark = MarkPlace & MarkSign;

type RootProps = {
  ink: string;
  stretches: ReadonlyArray<RootStretch>;
  visibleUntil: MovingNumber;
  width: number;
};

export type RootStretch = {
  height: number;
  marks: ReadonlyArray<RootMark>;
  path: string;
  top: number;
};

type StretchProps = {
  ink: string;
  stretch: RootStretch;
  visibleUntil: MovingNumber;
  width: number;
};
