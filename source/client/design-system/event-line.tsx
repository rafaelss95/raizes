import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/event-line.css';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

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
          <Words className="event-title" tag={WordsTag.NAME}>
            {props.title}
          </Words>
        ) : (
          <Pressable className="event-link event-title" onPress={props.onOpen}>
            {props.title}
          </Pressable>
        )}
        {props.detail.length === 0 ? null : (
          <Words className="event-detail" tag={WordsTag.PARAGRAPH}>
            {props.detail}
          </Words>
        )}
        <time className="event-time" dateTime={props.date}>
          {props.moment}
        </time>
      </div>
      <Pressable
        className="button button-icon event-mark"
        label={props.action.label}
        onPress={() => props.action.onPress()}
      >
        <props.action.icon weight={ICON_WEIGHT} />
      </Pressable>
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
