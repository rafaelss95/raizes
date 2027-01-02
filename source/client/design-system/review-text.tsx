import type { ReactNode } from 'react';
import { Button } from '@base-ui/react/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum ReviewWordLook {
  ANSWERED = 'answered',
  UNREAD = 'unread',
}

const lineElement = <span />;
const wordClasses = {
  [ReviewWordLook.ANSWERED]: 'review-answered',
  [ReviewWordLook.UNREAD]: 'review-unread',
} satisfies Record<ReviewWordLook, string>;
export const ReviewText = { Known, Line, Mark, Root, Word };

function Known(props: TextPartProps): ReactNode {
  return <u className="review-known">{props.children}</u>;
}

function Line(props: LineProps): ReactNode {
  return (
    <Button
      className="review-phrase-line"
      data-part="line"
      nativeButton={false}
      onClick={() => props.onPress()}
      render={lineElement}
    >
      {props.children}
    </Button>
  );
}

function Mark(props: TextPartProps): ReactNode {
  return <mark className="review-phrase">{props.children}</mark>;
}

function Root(props: TextPartProps): ReactNode {
  return (
    <Words className="review-text" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

function Word(props: WordProps): ReactNode {
  return <span className={wordClasses[props.look]}>{props.children}</span>;
}

type LineProps = { children: ReactNode; onPress: () => void };

type TextPartProps = { children: ReactNode };

type WordProps = { children: string; look: ReviewWordLook };
