import type { ReactNode } from 'react';
import type { OptionSubject } from '#source/client/design-system/option-drawing';
import { iconPaths } from '#source/client/design-system/icon-paths';
import { LineDrawing } from '#source/client/design-system/line-drawing';
import { LockDrawing, LockLook } from '#source/client/design-system/lock-drawing';
import { OptionDrawing } from '#source/client/design-system/option-drawing';
import '#source/client/design-system/option-card.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function OptionCards(props: OptionCardsProps): ReactNode {
  return <div className="option-cards">{props.children}</div>;
}

export function OptionCard(props: OptionCardProps): ReactNode {
  return (
    <button className="option-card" disabled={props.isLocked} onClick={props.onPress} type="button">
      <span className="option-icon">
        <OptionDrawing subject={props.subject} />
      </span>
      <span className="option-words">
        <Words className="option-name" tag={WordsTag.NAME}>
          {props.name}
        </Words>
        <Words className="option-note" tag={WordsTag.NOTE}>
          {props.note}
        </Words>
      </span>
      <span className="option-end">
        {props.isLocked ? (
          <LockDrawing look={LockLook.CARD} />
        ) : (
          <LineDrawing className="option-arrow" path={iconPaths.forward} />
        )}
      </span>
    </button>
  );
}

type OptionCardProps = {
  isLocked: boolean;
  name: string;
  note: string;
  onPress: () => void;
  subject: OptionSubject;
};

type OptionCardsProps = { children: ReactNode };
