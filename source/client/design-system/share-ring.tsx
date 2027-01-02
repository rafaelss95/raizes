import type { ReactNode } from 'react';
import type { ShareColor } from '#source/client/design-system/share-color';
import '#source/client/design-system/share.css';

export function ShareRing(props: ShareRingProps): ReactNode {
  return (
    <div className="share-ring">
      <svg aria-label={props.label} className="share-ring-drawing" role="img" viewBox="0 0 100 100">
        {props.arcs.map(({ color, length, start }) => (
          <circle
            className="share-ring-arc"
            cx="50"
            cy="50"
            data-color={color}
            data-part="share-ring-arc"
            fill="none"
            key={start}
            pathLength={props.circleLength}
            r="42"
            strokeDasharray={`${String(length)} ${String(props.circleLength - length)}`}
            strokeDashoffset={-start}
            strokeWidth="15"
          />
        ))}
      </svg>
      <div className="share-ring-middle">{props.children}</div>
    </div>
  );
}

type RingArc = { color: ShareColor; length: number; start: number };

type ShareRingProps = {
  arcs: ReadonlyArray<RingArc>;
  children: ReactNode;
  circleLength: number;
  label: string;
};
