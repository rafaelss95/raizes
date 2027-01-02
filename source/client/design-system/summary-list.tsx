import type { ReactNode } from 'react';
import '#source/client/design-system/summary-list.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const SummaryList = { Row, Rows, Section };

function Row({ notes, onPress, title }: SummaryRowProps): ReactNode {
  const texts = (
    <>
      <Words className="summary-row-title" tag={WordsTag.NAME}>
        {title}
      </Words>
      {notes.map((note) => (
        <small className="summary-row-note" key={note}>
          {note}
        </small>
      ))}
    </>
  );
  return onPress == null ? (
    <li className="summary-item summary-row">{texts}</li>
  ) : (
    <li className="summary-item">
      <button className="summary-row" data-pressable onClick={() => onPress()} type="button">
        {texts}
      </button>
    </li>
  );
}

function Rows(props: SummaryRowsProps): ReactNode {
  return <ul className="summary-rows">{props.children}</ul>;
}

function Section({ children, count, title }: SummarySectionProps): ReactNode {
  return (
    <section className="summary-section">
      <Words className="summary-title" tag={WordsTag.HEADING_3}>
        {title}
        {count === 0 ? null : (
          <>
            {' '}
            <span className="summary-count">{count}</span>
          </>
        )}
      </Words>
      {children}
    </section>
  );
}

type SummaryRowProps = {
  notes: ReadonlyArray<string>;
  onPress?: (() => void) | undefined;
  title: string;
};

type SummaryRowsProps = { children: ReactNode };

type SummarySectionProps = { children: ReactNode; count: number; title: string };
