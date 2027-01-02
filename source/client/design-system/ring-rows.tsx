import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const RingRows = { Item, Ordered, Root, Waiting };

function Item(props: RingRowProps): ReactNode {
  const ring = useStyleProperties<HTMLSpanElement>({ '--color': props.color });
  return (
    <li className="suggestion-item">
      <Pressable className="suggestion-row" onPress={props.onPress}>
        <span aria-hidden="true" className="question-letters" ref={ring}>
          {props.letters}
        </span>
        <span>
          <Words className="suggestion-title" tag={WordsTag.NAME}>
            {props.title}
          </Words>
          {props.details.map((detail) => (
            <small className="suggestion-detail" key={detail}>
              {detail}
            </small>
          ))}
        </span>
      </Pressable>
    </li>
  );
}

function Ordered(props: RingRowsProps): ReactNode {
  return <ol className="suggestion-rows">{props.children}</ol>;
}

function Root(props: RingRowsProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

function Waiting(props: WaitingRowProps): ReactNode {
  return (
    <li className="request-waiting suggestion-item">
      <span>
        <Words className="request-heading" tag={WordsTag.NAME}>
          {props.title}
        </Words>
        <Words className="request-since" tag={WordsTag.NOTE}>
          {props.detail}
        </Words>
      </span>
      {props.children}
    </li>
  );
}

type RingRowProps = {
  color: string;
  details: ReadonlyArray<string>;
  letters: string;
  onPress: () => void;
  title: string;
};

type RingRowsProps = { children: ReactNode };

type WaitingRowProps = { children: ReactNode; detail: string; title: string };
