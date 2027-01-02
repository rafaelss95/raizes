import type { ReactNode } from 'react';

export function LineDrawing({ className, label, path }: LineDrawingProps): ReactNode {
  return (
    <svg aria-hidden={label == null} aria-label={label} className={className} viewBox="0 0 24 24">
      <path d={path} />
    </svg>
  );
}

type LineDrawingProps = { className: string; label?: string | undefined; path: string };
