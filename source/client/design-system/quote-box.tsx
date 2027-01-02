import type { ReactNode } from 'react';
import '#source/client/design-system/quote-box.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function QuoteBox(props: QuoteBoxProps): ReactNode {
  return (
    <Words className="quote-box" tag={WordsTag.PARAGRAPH}>
      <Words className="quote-box-title" tag={WordsTag.NOTE}>
        {props.title}
      </Words>
      {props.children}
    </Words>
  );
}

type QuoteBoxProps = { children: string; title: string };
