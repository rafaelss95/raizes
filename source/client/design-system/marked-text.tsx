import type { ReactNode } from 'react';
import { Fragment } from 'react';

export function MarkedText(props: MarkedTextProps): ReactNode {
  let place = 0;
  return props.pieces.map(({ isFound, text }) => {
    const key = place;
    place += text.length;
    return isFound ? (
      <mark className="found-word" key={key}>
        {text}
      </mark>
    ) : (
      <Fragment key={key}>{text}</Fragment>
    );
  });
}

type MarkedTextProps = { pieces: ReadonlyArray<TextPiece> };

export type TextPiece = { isFound: boolean; text: string };
