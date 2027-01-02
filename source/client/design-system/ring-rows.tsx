import type { ReactNode } from 'react';
import { RowList } from '#source/client/design-system/row-list';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const RingRows = { Item, Ordered: RowList.Ordered, Root: RowList.Root, Waiting };

function Item(props: RingRowProps): ReactNode {
  const ring = useStyleProperties<HTMLSpanElement>({ '--color': props.color });
  return (
    <RowList.Row
      mark={
        <span aria-hidden="true" className="question-letters" ref={ring}>
          {props.letters}
        </span>
      }
      onPress={props.onPress}
    >
      <Words className="suggestion-title" tag={WordsTag.NAME}>
        {props.title}
      </Words>
      {props.details.map((detail) => (
        <small className="suggestion-detail" key={detail}>
          {detail}
        </small>
      ))}
    </RowList.Row>
  );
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

type WaitingRowProps = { children: ReactNode; detail: string; title: string };
