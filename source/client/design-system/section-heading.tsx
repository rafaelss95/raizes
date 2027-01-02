import type { ReactNode } from 'react';
import '#source/client/design-system/section-heading.css';

export enum HeadingSpace {
  ABOVE = 'above',
  BELOW = 'below',
  NONE = 'none',
  WIDE = 'wide',
}

export function PinnedSection(props: PinnedSectionProps): ReactNode {
  return (
    <section className="question-section">
      <h3 className="question-section-title">
        {props.title} <small className="question-count">{props.count}</small>
      </h3>
      {props.children}
    </section>
  );
}

export function SectionHeading(props: SectionHeadingProps): ReactNode {
  return (
    <h3 className="question-title section-heading" data-space={props.space ?? HeadingSpace.NONE}>
      {props.children}
    </h3>
  );
}

export function Hint(props: SectionHeadingProps): ReactNode {
  return (
    <p className="hint section-hint" data-space={props.space ?? HeadingSpace.NONE}>
      {props.children}
    </p>
  );
}

type PinnedSectionProps = { children: ReactNode; count: string; title: string };

type SectionHeadingProps = { children: ReactNode; space?: HeadingSpace | undefined };
