import type { ReactNode } from 'react';

export enum BadgeTone {
  PLAIN = 'plain',
  WARNING = 'warning',
}

const toneClasses = {
  [BadgeTone.PLAIN]: 'badge',
  [BadgeTone.WARNING]: 'badge warning',
} satisfies Record<BadgeTone, string>;

export function NoteBadge(props: NoteBadgeProps): ReactNode {
  return (
    <>
      {' '}
      <span className="badge-slot">
        <span className={toneClasses[props.tone]}>{props.label}</span>
      </span>
    </>
  );
}

export type NoteBadgeProps = { label: string; tone: BadgeTone };
