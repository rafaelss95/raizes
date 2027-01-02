import type { ReactNode } from 'react';
import type { OptionSubject } from '#source/client/design-system/option-drawing';
import { iconPaths } from '#source/client/design-system/icon-paths';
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
      <span className="option-end">{props.isLocked ? <LockDrawing /> : <ArrowDrawing />}</span>
    </button>
  );
}

function ArrowDrawing(): ReactNode {
  return (
    <svg aria-hidden="true" className="option-arrow" viewBox="0 0 24 24">
      <path d={iconPaths.forward} />
    </svg>
  );
}

function LockDrawing(): ReactNode {
  return (
    <svg aria-hidden="true" className="option-lock" viewBox="0 0 24 24">
      <path d="M7.500 10.500V7.500a4.500 4.500 0 0 1 9 0v3" />
      <rect height="9.500" rx="2.200" width="13" x="5.500" y="10.500" />
      <path d="M12 14.300v2" />
    </svg>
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
