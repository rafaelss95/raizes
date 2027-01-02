import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { MessageLetters } from '#source/client/design-system/message';
import { RowTitle } from '#source/client/design-system/row-title';

export const MessageRows = { Item, Root };

function Item(props: MessageRowProps): ReactNode {
  return (
    <li className="suggestion-item">
      <Pressable className="suggestion-row" onPress={props.onPress}>
        <MessageLetters letters={props.letters} />
        <span>
          <RowTitle detail={props.detail} title={props.title} />
          <span className="suggestion-extract">{props.extract}</span>
          {props.children}
        </span>
        <time className="suggestion-time" dateTime={props.date}>
          {props.moment}
        </time>
      </Pressable>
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
