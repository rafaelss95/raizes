import type { ReactNode } from 'react';

export enum CountTone {
  SOFT = 'soft',
  USUAL = 'usual',
}

const toneClasses = { [CountTone.SOFT]: 'people-total', [CountTone.USUAL]: '' } satisfies Record<
  CountTone,
  string
>;

export function ResultBar(props: ResultBarProps): ReactNode {
  return (
    <div className="people-count">
      <p aria-live="polite" className={toneClasses[props.tone ?? CountTone.SOFT]} data-part="count">
        {props.count}
      </p>
      {props.clear == null ? null : <ClearButton clear={props.clear} />}
      {props.children}
    </div>
  );
}

function ClearButton({ clear: { label, onPress } }: ClearButtonProps): ReactNode {
  return (
    <button className="people-clear" data-part="clear" onClick={onPress} type="button">
      {label}
    </button>
  );
}

type ClearAction = { label: string; onPress: () => void };

type ClearButtonProps = { clear: ClearAction };

type ResultBarProps = {
  children?: ReactNode;
  clear: ClearAction | null;
  count: string;
  tone?: CountTone | undefined;
};
