import type { ReactNode } from 'react';
import '#source/client/design-system/fact-fold.css';

export function FactFold(props: FactFoldProps): ReactNode {
  return (
    <details className="fact-fold" open={props.isOpen}>
      <summary className="fact-fold-title">
        <b>{props.title}</b>
        <small className="fact-fold-value">{props.value}</small>
        <svg
          aria-hidden="true"
          className="fact-fold-chevron"
          fill="none"
          height="16"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          width="16"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      {props.children}
    </details>
  );
}

type FactFoldProps = {
  children: ReactNode;
  isOpen?: boolean | undefined;
  title: string;
  value: string;
};
