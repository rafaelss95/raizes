import type { ReactNode } from 'react';
import { useId, useRef } from 'react';
import type { AreaMarker } from '#source/client/design-system/area-map';
import type { ChosenShare } from '#source/client/design-system/chosen-share';
import { ChoiceBox, HeldChoiceBox } from '#source/client/design-system/choice-box';
import { useFocusOnReturn } from '#source/client/design-system/focus';
import '#source/client/design-system/choice-row.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function LockedRow(props: LockedRowProps): ReactNode {
  return (
    <div className="book-choice">
      <RowText detail={props.detail} name={props.name} />
      <i className="book-slot" ref={props.slot} />
      <em className="book-choice-lock">
        <svg aria-hidden="true" className="book-choice-lock-icon" viewBox="0 0 24 24">
          <rect height="10" rx="2.5" width="14" x="5" y="11" />
          <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
        </svg>
        {props.reason}
      </em>
    </div>
  );
}

export function OpeningRow(props: OpeningRowProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusOnReturn(button, props.isOpen);
  return (
    <div className="book-choice" data-share={props.share}>
      <button
        className="book-choice-open"
        data-part="open-choice"
        onClick={props.onOpen}
        ref={button}
        type="button"
      >
        <RowText detail={props.detail} name={props.name} />
        <span className="book-choice-more">
          <i className="book-slot" ref={props.slot} />
          <span className="book-choice-pill">{props.openLabel}</span>
        </span>
      </button>
      <HeldChoiceBox label={props.name} onTurn={props.onTurn} share={props.share} />
    </div>
  );
}

export function TurnRow(props: TurnRowProps): ReactNode {
  const id = useId();
  return (
    <label className="book-choice field-label" data-share={props.share} htmlFor={id}>
      <RowText detail={props.detail} name={props.name} />
      <i className="book-slot" ref={props.slot} />
      <ChoiceBox id={id} label={props.name} onTurn={props.onTurn} share={props.share} />
    </label>
  );
}

export function RowText(props: RowTextProps): ReactNode {
  return (
    <span className="book-choice-text">
      {props.name}
      <Words className="book-choice-count" tag={WordsTag.NOTE}>
        {props.detail}
      </Words>
    </span>
  );
}

type LockReason = { reason: string };

type LockedRowProps = LockReason & RowContent;

type OpeningParts = { isOpen: boolean; onOpen: () => void; openLabel: string };

type OpeningRowProps = OpeningParts & TurnRowProps;

type RowContent = RowSlot & RowTextProps;

type RowSlot = { slot: AreaMarker };

type RowTextProps = { detail: string; name: string };

type RowTurn = { onTurn: () => void; share: ChosenShare };

type TurnRowProps = RowContent & RowTurn;
