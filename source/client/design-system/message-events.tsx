import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const MessageEvents = { Item, Root };

function Item(props: MessageEventProps): ReactNode {
  return (
    <li className="suggestion-event">
      {props.title == null ? null : (
        <>
          <Words tag={WordsTag.NAME}>{props.title}</Words>{' '}
        </>
      )}
      <time className="suggestion-event-time" dateTime={props.date}>
        {props.moment}
      </time>
      {props.text.length === 0 ? null : (
        <Words className="suggestion-event-text" tag={WordsTag.PARAGRAPH}>
          {props.text}
        </Words>
      )}
      {props.children}
    </li>
  );
}

function Root(props: MessageEventsProps): ReactNode {
  return <ol className="suggestion-events">{props.children}</ol>;
}

type MessageEventProps = {
  children?: ReactNode;
  date: string;
  moment: string;
  text: string;
  title?: string | undefined;
};

type MessageEventsProps = { children: ReactNode };
