import type { ReactNode } from 'react';
import '#source/client/design-system/quote-box.css';

export function QuoteBox(props: QuoteBoxProps): ReactNode {
  return (
    <p className="quote-box">
      <small className="quote-box-title">{props.title}</small>
      {props.children}
    </p>
  );
}

type QuoteBoxProps = { children: string; title: string };
