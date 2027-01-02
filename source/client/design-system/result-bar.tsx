import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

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
      <Words
        className={toneClasses[props.tone ?? CountTone.SOFT]}
        isLive
        part="count"
        tag={WordsTag.PARAGRAPH}
      >
        {props.count}
      </Words>
      {props.clear == null ? null : <ClearButton clear={props.clear} />}
      {props.children}
    </div>
  );
}

function ClearButton({ clear: { label, onPress } }: ClearButtonProps): ReactNode {
  return (
    <Pressable className="people-clear" onPress={onPress} part="clear">
      {label}
    </Pressable>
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
