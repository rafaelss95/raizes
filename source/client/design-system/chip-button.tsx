import type { ReactNode } from 'react';
import '#source/client/design-system/chip-button.css';

export enum ChipSize {
  LARGE = 'large',
  SMALL = 'small',
}

enum ChipColumns {
  ONE = 'one',
  TWO = 'two',
}

export function ChipButton(props: ChipButtonProps): ReactNode {
  return (
    <button
      className="chip chip-button"
      data-part={props.part}
      data-size={props.size ?? ChipSize.SMALL}
      onClick={props.onPress}
      type="button"
    >
      {props.children}
    </button>
  );
}

export function ChipGroup(props: ChipGroupProps): ReactNode {
  return (
    <div className="chips" data-columns={props.columns ?? ChipColumns.ONE}>
      {props.children}
    </div>
  );
}

export function NotedChip(props: NotedChipProps): ReactNode {
  return (
    <button className="chip weak-link" data-part="noted-chip" onClick={props.onPress} type="button">
      <span>{props.children}</span>
      <small className="weak-link-level">{props.note}</small>
    </button>
  );
}

type ChipButtonProps = {
  children: ReactNode;
  onPress: () => void;
  part?: string | undefined;
  size?: ChipSize | undefined;
};

type ChipGroupProps = { children: ReactNode; columns?: ChipColumns };

type NotedChipProps = { children: string; note: string; onPress: () => void };
