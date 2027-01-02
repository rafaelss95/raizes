import type { ReactNode } from 'react';

export enum ChipTone {
  FOUND = 'found',
  QUIET = 'quiet',
  WAITING = 'waiting',
}

export function ToneChip(props: ToneChipProps): ReactNode {
  return (
    <span className="journal-chip" data-tone={props.tone}>
      {props.children}
    </span>
  );
}

type ToneChipProps = { children: ReactNode; tone: ChipTone };
