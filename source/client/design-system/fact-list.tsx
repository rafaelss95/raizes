import type { ReactNode } from 'react';

export const FactList = { Item, Root };

function Item(props: FactListItemProps): ReactNode {
  return (
    <div className="question-fact">
      <dt className="question-fact-label">
        {props.label}
        {props.mark == null ? null : <> {props.mark}</>}
      </dt>
      <dd>{props.children}</dd>
    </div>
  );
}

function Root(props: FactListProps): ReactNode {
  return <dl className="question-facts">{props.children}</dl>;
}

type FactListItemProps = { children: ReactNode; label: string; mark?: ReactNode };

type FactListProps = { children: ReactNode };
