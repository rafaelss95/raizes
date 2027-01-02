import type { ReactNode } from 'react';

export function CrossedText({ parts }: CrossedTextProps): ReactNode {
  return <PartsWithCrosses cross={<CrossIcon />} parts={parts} />;
}

export function SerifCrossedText({ cross, parts }: SerifCrossedTextProps): ReactNode {
  return (
    <PartsWithCrosses cross={<tspan fontFamily="Georgia, serif">{cross}</tspan>} parts={parts} />
  );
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

function PartsWithCrosses({ cross, parts }: PartsWithCrossesProps): ReactNode {
  const [firstPart, ...rest] = parts;
  return (
    <>
      {firstPart}
      {rest.length === 0 ? null : (
        <>
          {cross}
          <PartsWithCrosses cross={cross} parts={rest} />
        </>
      )}
    </>
  );
}

type CrossedTextProps = { parts: ReadonlyArray<string> };

type PartsWithCrossesDetails = { cross: ReactNode };

type PartsWithCrossesProps = CrossedTextProps & PartsWithCrossesDetails;

type SerifCrossedTextDetails = { cross: string };

type SerifCrossedTextProps = CrossedTextProps & SerifCrossedTextDetails;
