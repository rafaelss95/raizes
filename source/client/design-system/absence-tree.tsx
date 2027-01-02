import type { ReactNode } from 'react';
import '#source/client/design-system/absence-tree.css';

export enum AbsenceDotLook {
  PATH = 'path',
  PLAIN = 'plain',
}

const HALF = 0.5;
const NAME_BASELINE_IN_PIXELS = 4;
const NAME_GAP_IN_PIXELS = 11;
const dotClasses = {
  [AbsenceDotLook.PATH]: 'absence-dot absence-dot-path',
  [AbsenceDotLook.PLAIN]: 'absence-dot',
} satisfies Record<AbsenceDotLook, string>;
const lineClasses = {
  [AbsenceDotLook.PATH]: 'absence-line absence-line-path',
  [AbsenceDotLook.PLAIN]: 'absence-line',
} satisfies Record<AbsenceDotLook, string>;

export function AbsenceAnswer({ children }: AbsenceAnswerProps): ReactNode {
  return (
    <div aria-live="polite" className="absence-answer">
      {children}
    </div>
  );
}

export function AbsenceTree(props: AbsenceTreeProps): ReactNode {
  const { generations, height, lostCount, width } = props;
  return (
    <svg aria-hidden="true" className="absence-tree" viewBox={[0, 0, width, height].join(' ')}>
      {generations.map(({ dots, key }, depth) => (
        <g
          className="absence-generation"
          data-lost={depth < lostCount ? '' : undefined}
          data-part="absence-generation"
          key={key}
        >
          {dots.map(({ from, key: dotKey, look, x, y }) =>
            from == null ? null : (
              <path className={lineClasses[look]} d={lineBetween(from, { x, y })} key={dotKey} />
            ),
          )}
          {dots.map(({ key: dotKey, look, radius, x, y }) => (
            <circle className={dotClasses[look]} cx={x} cy={y} key={dotKey} r={radius} />
          ))}
          {dots.map(({ key: dotKey, name, x, y }) =>
            name == null ? null : (
              <text
                className="absence-name"
                key={dotKey}
                x={x + NAME_GAP_IN_PIXELS}
                y={y + NAME_BASELINE_IN_PIXELS}
              >
                {name}
              </text>
            ),
          )}
        </g>
      ))}
    </svg>
  );
}

function lineBetween(from: DotPlace, to: DotPlace): string {
  const middle = (from.y + to.y) * HALF;
  return `M${String(from.x)} ${String(from.y)}C${String(from.x)} ${String(middle)} ${String(to.x)} ${String(middle)} ${String(to.x)} ${String(to.y)}`;
}

type AbsenceAnswerProps = { children: ReactNode };

type AbsenceDot = DotIdentity & DotPlace & DotShape;

type AbsenceRow = { dots: ReadonlyArray<AbsenceDot>; key: string };

type AbsenceTreeProps = {
  generations: ReadonlyArray<AbsenceRow>;
  height: number;
  lostCount: number;
  width: number;
};

type DotIdentity = { from: DotPlace | null; key: string; name: string | null };

type DotPlace = { x: number; y: number };

type DotShape = { look: AbsenceDotLook; radius: number };
