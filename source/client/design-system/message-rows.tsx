import type { ReactNode } from 'react';
import { MessageLetters } from '#source/client/design-system/message';

export const MessageRows = { Item, Root };

function Item(props: MessageRowProps): ReactNode {
  return (
    <li className="suggestion-item">
      <button className="suggestion-row" onClick={props.onPress} type="button">
        <MessageLetters letters={props.letters} />
        <span>
          <b className="suggestion-title">{props.title}</b>
          {props.detail.length === 0 ? null : (
            <small className="suggestion-detail">{props.detail}</small>
          )}
          <span className="suggestion-extract">{props.extract}</span>
          {props.children}
        </span>
        <time className="suggestion-time" dateTime={props.date}>
          {props.moment}
        </time>
      </button>
    </li>
  );
}

function Root(props: MessageRowsProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

type MessageRowProps = RowPress & RowTexts;

type MessageRowsProps = { children: ReactNode };

type RowPress = { children: ReactNode; onPress: () => void };

type RowTexts = {
  date: string;
  detail: string;
  extract: string;
  letters: string;
  moment: string;
  title: string;
};
