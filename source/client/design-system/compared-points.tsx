import type { ReactNode } from 'react';
import '#source/client/design-system/compared-points.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum ComparedSide {
  HERE = 'here',
  THERE = 'there',
}

export function ComparedPoints(props: ComparedPointsProps): ReactNode {
  const { labels, points, sides, title } = props;
  return (
    <section className="compared-section">
      <Words className="compared-section-title" tag={WordsTag.HEADING_3}>
        {title}
      </Words>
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
    </section>
  );
}

type ComparedContent = {
  labels: Record<ComparedSide, string>;
  points: ReadonlyArray<ComparedPoint>;
  sides: ReadonlyArray<ComparedSide>;
};

type ComparedPoint = PointTitle & Record<ComparedSide, string>;

type ComparedPointsProps = ComparedContent & PointTitle;

type PointTitle = { title: string };
