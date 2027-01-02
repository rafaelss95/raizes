import type { ReactNode } from 'react';
import '#source/client/design-system/letter-rows.css';
import { Pressable } from '#source/client/design-system/button';
import { ForwardIcon } from '#source/client/design-system/icon';
import { Words, WordsTag } from '#source/client/design-system/typography';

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
      <Pressable className="letter-row suggestion-row" onPress={props.onPress} part="letter-row">
        <span
          aria-hidden="true"
          className="question-letters row-letters"
          data-line={props.line}
          data-side={props.side}
        >
          {props.letters}
        </span>
        <span>
          <Words className="suggestion-title" tag={WordsTag.NAME}>
            {props.title}
          </Words>
          <Words className="suggestion-detail" tag={WordsTag.NOTE}>
            {props.detail}
          </Words>
          {props.notes.map((note) => (
            <small className="row-note suggestion-detail" key={note}>
              {note}
            </small>
          ))}
        </span>
        <ForwardIcon />
      </Pressable>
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
