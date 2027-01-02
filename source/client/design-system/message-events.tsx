import type { ReactNode } from 'react';

export const MessageEvents = { Item, Root };

function Item(props: MessageEventProps): ReactNode {
  return (
    <li className="suggestion-event">
      <b>{props.title}</b>{' '}
      <time className="suggestion-event-time" dateTime={props.date}>
        {props.moment}
      </time>
      {props.text.length === 0 ? null : <p className="suggestion-event-text">{props.text}</p>}
    </li>
  );
}

function Root(props: MessageEventsProps): ReactNode {
  return <ol className="suggestion-events">{props.children}</ol>;
}

type MessageEventProps = { date: string; moment: string; text: string; title: string };

type MessageEventsProps = { children: ReactNode };
