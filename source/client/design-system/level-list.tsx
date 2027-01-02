import type { ReactNode } from 'react';
import type { LineDash } from '#source/client/design-system/level-line';
import { LevelLine } from '#source/client/design-system/level-line';
import { Words, WordsTag } from '#source/client/design-system/typography';

function LevelListItem(props: LevelListItemProps): ReactNode {
  return (
    <li
      className="level-item"
      data-chosen={props.isChosen ? true : undefined}
      data-part="level-list-item"
    >
      <LevelLine dash={props.dash} />
      <div>
        <Words className="level-name" tag={WordsTag.NAME}>
          {props.name}
        </Words>
        <Words className="level-meaning" tag={WordsTag.PARAGRAPH}>
          {props.meaning}
        </Words>
        {props.children}
      </div>
    </li>
  );
}

function LevelListReason(props: LevelListReasonProps): ReactNode {
  return (
    <Words className="level-reason" tag={WordsTag.PARAGRAPH}>
      <Words className="link-reason-title" tag={WordsTag.NAME}>
        {props.title}
      </Words>
      {props.text.length === 0 ? '' : ` ${props.text}`}
    </Words>
  );
}

function LevelListRoot(props: LevelListProps): ReactNode {
  return <ul className="level-items">{props.children}</ul>;
}

function LevelListText(props: LevelListProps): ReactNode {
  return (
    <Words className="level-intro" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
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
