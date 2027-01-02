import type { ReactNode } from 'react';
import '#source/client/design-system/chip-button.css';

export enum ChipSize {
  LARGE = 'large',
  SMALL = 'small',
}

export enum ChipColumns {
  ONE = 'one',
  TWO = 'two',
}

export enum NoteTone {
  PLAIN = 'plain',
  QUIET = 'quiet',
}

export function ChipButton(props: ChipButtonProps): ReactNode {
  return (
    <button
      className="chip chip-button"
      data-go-to={props.personId}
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
    <button
      aria-label={props.label}
      className="chip weak-link"
      data-go-to={props.personId}
      data-part="noted-chip"
      onClick={props.onPress}
      type="button"
    >
      <span>{props.children}</span>
      <small className="weak-link-note" data-tone={props.tone ?? NoteTone.QUIET}>
        {props.note}
      </small>
    </button>
  );
}

type ChipButtonProps = {
  children: ReactNode;
  onPress: () => void;
  part?: string | undefined;
  personId?: string | undefined;
  size?: ChipSize | undefined;
};

type ChipGroupProps = { children: ReactNode; columns?: ChipColumns };

type NotedChipProps = {
  children: string;
  label?: string;
  note: string;
  onPress: () => void;
  personId?: string;
  tone?: NoteTone;
};
