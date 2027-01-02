import type { ReactNode } from 'react';
import '#source/client/design-system/date-item.css';

export function DateActions(props: DatePartProps): ReactNode {
  return <div className="button-row date-actions">{props.children}</div>;
}

export function DateSentence(props: DatePartProps): ReactNode {
  return <p className="date-sentence">{props.children}</p>;
}

type DatePartProps = { children: ReactNode };
