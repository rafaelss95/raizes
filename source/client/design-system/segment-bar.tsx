import type { ReactNode } from 'react';
import { span as MovingSpan } from 'motion/react-m';
import '#source/client/design-system/segment-bar.css';

export enum SegmentFill {
  DASHED = 'dashed',
  EMPTY = 'empty',
  HATCHED = 'hatched',
  MUTED = 'muted',
  SOFT = 'soft',
  SOLID = 'solid',
}

export function SegmentBar(props: SegmentBarProps): ReactNode {
  return (
    <span aria-hidden="true" className="segment-bar" data-part="segment-bar">
      {props.segments.map(({ count, fill }) => (
        <MovingSpan
          animate={{ flexGrow: count }}
          className="segment-bar-part"
          data-fill={fill}
          data-part="segment-bar-part"
          initial={false}
          key={fill}
        />
      ))}
    </span>
  );
}

export function SegmentLegend(props: SegmentLegendProps): ReactNode {
  return (
    <ul aria-label={props.label} className="segment-legend">
      {props.items.map(({ fill, text }) => (
        <li className="segment-legend-item" key={fill}>
          <span aria-hidden="true" className="segment-swatch" data-fill={fill} />
          {text}
        </li>
      ))}
    </ul>
  );
}

export type BarSegment = { count: number; fill: SegmentFill };

type LegendItem = { fill: SegmentFill; text: string };

type SegmentBarProps = { segments: ReadonlyArray<BarSegment> };

type SegmentLegendProps = { items: ReadonlyArray<LegendItem>; label: string };
