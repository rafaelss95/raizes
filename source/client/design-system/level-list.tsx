import type { ReactNode } from 'react';
import type { LineDash } from '#source/client/design-system/level-line';
import { LevelLine } from '#source/client/design-system/level-line';

function LevelListItem(props: LevelListItemProps): ReactNode {
  return (
    <li
      className="level-item"
      data-chosen={props.isChosen ? true : undefined}
      data-part="level-list-item"
    >
      <LevelLine dash={props.dash} />
      <div>
        <b className="level-name">{props.name}</b>
        <p className="level-meaning">{props.meaning}</p>
        {props.children}
      </div>
    </li>
  );
}

function LevelListReason(props: LevelListReasonProps): ReactNode {
  return (
    <p className="level-reason">
      <b className="link-reason-title">{props.title}</b>
      {props.text.length === 0 ? '' : ` ${props.text}`}
    </p>
  );
}

function LevelListRoot(props: LevelListProps): ReactNode {
  return <ul className="level-items">{props.children}</ul>;
}

function LevelListText(props: LevelListProps): ReactNode {
  return <p className="level-intro">{props.children}</p>;
}

export const LevelList = {
  Item: LevelListItem,
  Reason: LevelListReason,
  Root: LevelListRoot,
  Text: LevelListText,
} as const;

type LevelListItemProps = LevelMark & LevelText;

type LevelListProps = { children: ReactNode };

type LevelListReasonProps = { text: string; title: string };

type LevelMark = { dash: LineDash; isChosen: boolean };

type LevelText = { children: ReactNode; meaning: string; name: string };
