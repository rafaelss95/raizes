import type { ReactNode } from 'react';
import '#source/client/design-system/date-item.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function DateActions(props: DatePartProps): ReactNode {
  return <div className="button-row date-actions">{props.children}</div>;
}

export function DateSentence(props: DatePartProps): ReactNode {
  return (
    <Words className="date-sentence" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

type DatePartProps = { children: ReactNode };
