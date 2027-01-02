import type { ReactNode } from 'react';

export function ComparedText(props: ComparedTextProps): ReactNode {
  return (
    <section>
      <h3 className="correction-title">{props.title}</h3>
      <p className="correction-text">
        {props.start}
        {props.changed.length === 0 ? null : <mark className="changed-text">{props.changed}</mark>}
        {props.end}
      </p>
    </section>
  );
}

export function TextComparison(props: TextComparisonProps): ReactNode {
  return <div className="correction-texts">{props.children}</div>;
}

type ComparedTextProps = { changed: string; end: string; start: string; title: string };

type TextComparisonProps = { children: ReactNode };
