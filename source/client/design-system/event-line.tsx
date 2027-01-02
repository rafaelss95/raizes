import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/event-line.css';

export enum EventLineLook {
  FRESH = 'fresh',
  PLAIN = 'plain',
}

const ICON_WEIGHT = 1.8;
export const EventLine = { Item, Root };

function Item(props: EventLineItemProps): ReactNode {
  return (
    <li className="event" data-look={props.look}>
      <span className="event-icon">
        <props.icon weight={ICON_WEIGHT} />
      </span>
      <div>
        {props.onOpen == null ? (
          <b className="event-title">{props.title}</b>
        ) : (
          <button className="event-link event-title" onClick={props.onOpen} type="button">
            {props.title}
          </button>
        )}
        {props.detail.length === 0 ? null : <p className="event-detail">{props.detail}</p>}
        <time className="event-time" dateTime={props.date}>
          {props.moment}
        </time>
      </div>
      <button
        aria-label={props.action.label}
        className="button button-icon event-mark"
        onClick={() => props.action.onPress()}
        type="button"
      >
        <props.action.icon weight={ICON_WEIGHT} />
      </button>
    </li>
  );
}

function Root(props: EventLineProps): ReactNode {
  return <ol className="event-line">{props.children}</ol>;
}

type EventAction = { icon: IconComponent; label: string; onPress: () => void };

type EventLineItemProps = {
  action: EventAction;
  date: string;
  detail: string;
  icon: IconComponent;
  look: EventLineLook;
  moment: string;
  onOpen: (() => void) | null;
  title: string;
};

type EventLineProps = { children: ReactNode };
