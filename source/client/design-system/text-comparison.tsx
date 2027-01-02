import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function ComparedText(props: ComparedTextProps): ReactNode {
  return (
    <section>
      <Words className="correction-title" tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
      <Words className="correction-text" tag={WordsTag.PARAGRAPH}>
        {props.start}
        {props.changed.length === 0 ? null : <mark className="changed-text">{props.changed}</mark>}
        {props.end}
      </Words>
    </section>
  );
}

export function TextComparison(props: TextComparisonProps): ReactNode {
  return <div className="correction-texts">{props.children}</div>;
}

type ComparedTextProps = { changed: string; end: string; start: string; title: string };

type TextComparisonProps = { children: ReactNode };
