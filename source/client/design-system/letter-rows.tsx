import type { ReactNode } from 'react';
import '#source/client/design-system/letter-rows.css';
import { ForwardIcon } from '#source/client/design-system/icon';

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
    <li className="suggestion-item">
      <button
        className="letter-row suggestion-row"
        data-part="letter-row"
        onClick={props.onPress}
        type="button"
      >
        <span
          aria-hidden="true"
          className="question-letters row-letters"
          data-line={props.line}
          data-side={props.side}
        >
          {props.letters}
        </span>
        <span>
          <b className="suggestion-title">{props.title}</b>
          <small className="suggestion-detail">{props.detail}</small>
          {props.notes.map((note) => (
            <small className="row-note suggestion-detail" key={note}>
              {note}
            </small>
          ))}
        </span>
        <ForwardIcon />
      </button>
    </li>
  );
}

function LetterRowsRoot(props: LetterRowsProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

export const LetterRows = { Root: LetterRowsRoot, Row: LetterRow } as const;

type LetterRowProps = RowMark & RowPress & RowText;

type LetterRowsProps = { children: ReactNode };

type RowMark = { letters: string; line: RingLine; side: RowSide };

type RowPress = { onPress: () => void };

type RowText = { detail: string; notes: ReadonlyArray<string>; title: string };
