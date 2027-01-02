import type { ReactNode } from 'react';
import '#source/client/design-system/list.css';

export enum ListLook {
  BOXED = 'boxed',
  BULLETED = 'bulleted',
  CARDS = 'cards',
  DIVIDED = 'divided',
  PLAIN = 'plain',
  SEPARATED = 'separated',
  SPACED = 'spaced',
}

export const List = { Item, Root };

function Item(props: ListProps): ReactNode {
  return (
    <li className="list-item" data-part={props.part}>
      {props.children}
    </li>
  );
}

function Root(props: ListRootProps): ReactNode {
  return (
    <ul
      aria-label={props.label}
      className="list"
      data-look={props.look ?? ListLook.PLAIN}
      data-part={props.part}
    >
      {props.children}
    </ul>
  );
}

type ListLabel = { label?: string | undefined; look?: ListLook | undefined };

type ListProps = { children: ReactNode; part?: string | undefined };

type ListRootProps = ListLabel & ListProps;
