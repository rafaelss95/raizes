import type { ReactNode } from 'react';
import { Fragment } from 'react';

export function CrossText({ cross, text }: CrossTextProps): ReactNode {
  return text.split(cross).map((part, index) => (
    <Fragment key={`${String(index)} ${part}`}>
      {index === 0 ? null : (
        <svg
          aria-hidden="true"
          className="cross-icon"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.3"
          viewBox="0 0 8 12"
        >
          <path d="M4 .7v10.6M1 4h6" />
        </svg>
      )}
      {part}
    </Fragment>
  ));
}

type CrossTextProps = { cross: string; text: string };
