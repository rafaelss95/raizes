import type { ReactNode } from 'react';
import { MessageLetters } from '#source/client/design-system/message';
import { RowList } from '#source/client/design-system/row-list';
import { RowTitle } from '#source/client/design-system/row-title';

export const MessageRows = { Item, Root: RowList.Root };

function Item(props: MessageRowProps): ReactNode {
  return (
    <RowList.Row
      end={
        <time className="suggestion-time" dateTime={props.date}>
          {props.moment}
        </time>
      }
      mark={<MessageLetters letters={props.letters} />}
      onPress={props.onPress}
    >
      <RowTitle detail={props.detail} title={props.title} />
      <span className="suggestion-extract">{props.extract}</span>
      {props.children}
    </RowList.Row>
  );
}

type MessageRowProps = RowPress & RowTexts;

type RowPress = { children: ReactNode; onPress: () => void };

type RowTexts = {
  date: string;
  detail: string;
  extract: string;
  letters: string;
  moment: string;
  title: string;
};
