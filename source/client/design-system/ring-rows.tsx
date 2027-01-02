import type { ReactNode } from 'react';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export const RingRows = { Item, Ordered, Root, Waiting };

function Item(props: RingRowProps): ReactNode {
  const ring = useStyleProperties<HTMLSpanElement>({ '--color': props.color });
  return (
    <li className="suggestion-item">
      <button className="suggestion-row" onClick={props.onPress} type="button">
        <span aria-hidden="true" className="question-letters" ref={ring}>
          {props.letters}
        </span>
        <span>
          <b className="suggestion-title">{props.title}</b>
          {props.details.map((detail) => (
            <small className="suggestion-detail" key={detail}>
              {detail}
            </small>
          ))}
        </span>
      </button>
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
        <b className="request-heading">{props.title}</b>
        <small className="request-since">{props.detail}</small>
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
