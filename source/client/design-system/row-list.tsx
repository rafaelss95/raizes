import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';

export enum RowLook {
  FACE = 'face',
  LETTERS = 'letters',
  MOVE = 'move',
  PLAIN = 'plain',
  SHARE = 'share',
}

const looks: Record<RowLook, LookClasses> = {
  [RowLook.FACE]: { row: 'people-row suggestion-row', words: 'who' },
  [RowLook.LETTERS]: { row: 'letter-row suggestion-row' },
  [RowLook.MOVE]: { row: 'move-row suggestion-row' },
  [RowLook.PLAIN]: { row: 'suggestion-row' },
  [RowLook.SHARE]: { row: 'share-row' },
};
export const RowList = { Ordered, Root, Row };

function Ordered(props: RowListProps): ReactNode {
  return <ol className="suggestion-rows">{props.children}</ol>;
}

function Root(props: RowListProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

function Row({ children, end, look = RowLook.PLAIN, mark, onPress, part }: RowProps): ReactNode {
  const { row, words } = looks[look];
  return (
    <li className="suggestion-item">
      <Pressable className={row} onPress={onPress} part={part}>
        {mark}
        <span className={words}>{children}</span>
        {end}
      </Pressable>
    </li>
  );
}

type LookClasses = { row: string; words?: string };

type RowListProps = { children: ReactNode };

type RowProps = {
  children: ReactNode;
  end?: ReactNode;
  look?: RowLook;
  mark: ReactNode;
  onPress: () => void;
  part?: string;
};
