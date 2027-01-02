import type { ReactNode } from 'react';

export const MessageEvents = { Item, Root };

function Item(props: MessageEventProps): ReactNode {
  return (
    <li className="suggestion-event">
      {props.title == null ? null : (
        <>
          <b>{props.title}</b>{' '}
        </>
      )}
      <time className="suggestion-event-time" dateTime={props.date}>
        {props.moment}
      </time>
      {props.text.length === 0 ? null : <p className="suggestion-event-text">{props.text}</p>}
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
