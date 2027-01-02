import type { ReactNode } from 'react';
import { useId, useLayoutEffect, useMemo, useRef } from 'react';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { useFirstFocus, useKeys } from '#source/client/design-system/focus';
import { BackIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/cover-panel.css';

export function CoverPanel(props: CoverPanelProps): ReactNode {
  const { listKey, onLeave } = props;
  const titleId = useId();
  const back = useFirstFocus<HTMLButtonElement>();
  const list = useRef<HTMLDivElement>(null);
  const shownKey = useRef(listKey);
  useKeys(useMemo(() => new Map([['Escape', onLeave]]), [onLeave]));
  useLayoutEffect(() => {
    if (list.current != null && shownKey.current !== listKey) {
      list.current.scrollTop = 0;
    }
    shownKey.current = listKey;
  }, [listKey]);
  return (
    <fieldset aria-labelledby={titleId} className="book-picker" data-part="cover-panel">
      <div className="window-head">
        <button
          aria-label={props.backLabel}
          className="suggestions-back"
          data-part="panel-back"
          onClick={onLeave}
          ref={back}
          type="button"
        >
          <BackIcon size={20} />
        </button>
        <h2 className="window-title" id={titleId}>
          {props.title}
        </h2>
        <HeadNote>{props.note}</HeadNote>
      </div>
      <div className="book-picker-tools">{props.tools}</div>
      <div className="book-picker-list" data-scroll-area ref={list}>
        {props.children}
      </div>
      <div className="sheet-foot">
        <Button look={ButtonLook.PRIMARY} onPress={onLeave} part="panel-done">
          {props.doneLabel}
        </Button>
      </div>
    </fieldset>
  );
}

export function HeadNote(props: HeadNoteProps): ReactNode {
  return (
    <p aria-live="polite" className="book-total" data-part="head-note">
      {props.children}
    </p>
  );
}

export function PanelHint(props: HeadNoteProps): ReactNode {
  return (
    <p aria-live="polite" className="book-picker-hint" data-part="panel-hint">
      {props.children}
    </p>
  );
}

type CoverPanelProps = PanelContent & PanelLabels & PanelTurns;

type HeadNoteProps = { children: string };

type PanelContent = { children: ReactNode; note: string; tools: ReactNode };

type PanelLabels = { backLabel: string; doneLabel: string; title: string };

type PanelTurns = { listKey: string; onLeave: () => void };
