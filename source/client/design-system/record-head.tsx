import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function RecordHead(props: RecordHeadProps): ReactNode {
  return (
    <>
      <Words className="question-title" tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
      <Words className="hint" tag={WordsTag.PARAGRAPH}>
        {props.text}
      </Words>
      <Words className="journal-status" tag={WordsTag.PARAGRAPH}>
        {props.status} {props.chip}
      </Words>
    </>
  );
}

type RecordHeadProps = { chip: ReactNode; status: string; text: string; title: string };
