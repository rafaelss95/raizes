import type { ReactNode } from 'react';

export enum DotLook {
  FILLED = 'filled',
  HOLLOW = 'hollow',
}

export const DotLine = { Item, Root };

function Item(props: DotLineItemProps): ReactNode {
  return (
    <li className="journal-event" data-dot={props.look ?? DotLook.HOLLOW}>
      <b>{props.title}</b>
      {props.moment == null ? null : (
        <time className="journal-event-text" dateTime={props.date}>
          {props.moment}
        </time>
      )}
      {props.text.length === 0 ? null : <p className="journal-event-text">{props.text}</p>}
      {props.children}
    </li>
  );
}

function Root(props: DotLineProps): ReactNode {
  return <ol className="journal-line">{props.children}</ol>;
}

type DotLineItemProps = {
  children?: ReactNode;
  date?: string | undefined;
  look?: DotLook | undefined;
  moment?: string | null | undefined;
  text: string;
  title: string;
};

type DotLineProps = { children: ReactNode };
