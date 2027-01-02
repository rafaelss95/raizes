import type { ReactNode } from 'react';
import '#source/client/design-system/section-heading.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum HeadingSpace {
  ABOVE = 'above',
  BELOW = 'below',
  NONE = 'none',
  WIDE = 'wide',
}

export function PinnedSection(props: PinnedSectionProps): ReactNode {
  return (
    <section className="question-section">
      <Words className="question-section-title" tag={WordsTag.HEADING_3}>
        {props.title}{' '}
        <Words className="question-count" tag={WordsTag.NOTE}>
          {props.count}
        </Words>
      </Words>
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
