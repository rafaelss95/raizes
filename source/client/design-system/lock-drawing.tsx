import type { ReactNode } from 'react';

const LOCK_PATH =
  'M7.500 10.500V7.500a4.500 4.500 0 0 1 9 0v3M7.700 10.500h8.600a2.200 2.200 0 0 1 2.200 2.200v5.100a2.200 2.200 0 0 1-2.200 2.200h-8.600a2.200 2.200 0 0 1-2.200-2.200v-5.100a2.200 2.200 0 0 1 2.200-2.200zM12 14.300v2';

export function LockDrawing({ label }: LockDrawingProps): ReactNode {
  return (
    <svg
      aria-hidden={label == null}
      aria-label={label}
      className="lock-drawing"
      viewBox="0 0 24 24"
    >
      <path d={LOCK_PATH} />
    </svg>
  );
}

export function LockedSeal(): ReactNode {
  return (
    <span className="locked-seal">
      <LockDrawing />
    </span>
  );
}

type LockDrawingProps = { label?: string | undefined };
