import type { ReactNode } from 'react';
import '#source/client/design-system/compared-points.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum ComparedSide {
  HERE = 'here',
  THERE = 'there',
}

export function ComparedPoints(props: ComparedPointsProps): ReactNode {
  const { labels, points, sides } = props;
  return (
    <>
      {points.map((point) => (
        <article aria-label={point.title} className="compared-point" key={point.title}>
          <Words className="compared-point-title" tag={WordsTag.HEADING_4}>
            {point.title}
          </Words>
          <dl className="compared-sides">
            {sides.map((side) => (
              <div className="compared-side" data-side={side} key={side}>
                <dt className="compared-side-label">{labels[side]}</dt>
                <dd>{point[side]}</dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </>
  );
}

type ComparedPoint = PointTitle & Record<ComparedSide, string>;

type ComparedPointsProps = {
  labels: Record<ComparedSide, string>;
  points: ReadonlyArray<ComparedPoint>;
  sides: ReadonlyArray<ComparedSide>;
};

type PointTitle = { title: string };
