import type { ReactNode } from 'react';
import { Fragment } from 'react';

export function CrossedText({ cross, text }: CrossedTextProps): ReactNode {
  return withCrosses(text.split(cross), <CrossIcon />);
}

export function SerifCrossedText({ cross, text }: CrossedTextProps): ReactNode {
  return withCrosses(text.split(cross), <tspan fontFamily="Georgia, serif">{cross}</tspan>);
}

function CrossIcon(): ReactNode {
  return (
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
  );
}

function withCrosses(parts: ReadonlyArray<string>, cross: ReactNode): ReactNode {
  return parts.map((part, index) => (
    <Fragment key={`${String(index)} ${part}`}>
      {index === 0 ? null : cross}
      {part}
    </Fragment>
  ));
}

type CrossedTextProps = { cross: string; text: string };
