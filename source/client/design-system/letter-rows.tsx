import type { ReactNode } from 'react';
import '#source/client/design-system/letter-rows.css';
import { ForwardIcon } from '#source/client/design-system/icon';
import { RowList, RowLook } from '#source/client/design-system/row-list';
import { RowTitle } from '#source/client/design-system/row-title';

export enum RingLine {
  DASHED = 'dashed',
  SOLID = 'solid',
}

export enum RowSide {
  FIRST = 'first',
  NONE = 'none',
  SECOND = 'second',
}

function LetterRow(props: LetterRowProps): ReactNode {
  return (
    <RowList.Row
      end={<ForwardIcon />}
      look={RowLook.LETTERS}
      mark={
        <span
          aria-hidden="true"
          className="question-letters row-letters"
          data-line={props.line}
          data-side={props.side}
        >
          {props.letters}
        </span>
      }
      onPress={props.onPress}
      part="letter-row"
    >
      <RowTitle detail={props.detail} title={props.title} />
      {props.notes.map((note) => (
        <small className="row-note suggestion-detail" key={note}>
          {note}
        </small>
      ))}
    </RowList.Row>
  );
}

export const LetterRows = { Root: RowList.Root, Row: LetterRow } as const;

type LetterRowProps = RowMark & RowPress & RowText;

type RowMark = { letters: string; line: RingLine; side: RowSide };

type RowPress = { onPress: () => void };

type RowText = { detail: string; notes: ReadonlyArray<string>; title: string };
