import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { WrittenHtml } from '#source/client/design-system/written-html';

export const ClueRows = { Item, Root };

export enum ClueTone {
  USUAL = 'usual',
  WARNING = 'warning',
}

const badgeClasses = {
  [ClueTone.USUAL]: 'badge',
  [ClueTone.WARNING]: 'badge warning',
} satisfies Record<ClueTone, string>;

function ClueButton(props: ClueButtonProps): ReactNode {
  const { hasFocus } = props;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (hasFocus) {
      button.current?.focus();
    }
  }, [hasFocus]);
  return (
    <button
      aria-haspopup="dialog"
      className="hypothesis-button"
      onClick={props.onPress}
      ref={button}
      type="button"
    >
      {props.title}
    </button>
  );
}

function Item(props: ClueRowProps): ReactNode {
  const { hasFocus, onPress, title } = props;
  return (
    <div className={onPress == null ? 'row' : 'hypothesis row'} data-part="hypothesis">
      <div>
        <div className="row-title">
          {onPress == null ? (
            <span>{title}</span>
          ) : (
            <ClueButton hasFocus={hasFocus} onPress={onPress} title={title} />
          )}
          <span className="badge-corner">
            <span className={badgeClasses[props.tone]} data-part="badge">
              {props.badge}
            </span>
          </span>
        </div>
        <WrittenHtml html={props.html} />
      </div>
    </div>
  );
}

function Root(props: ClueRowsProps): ReactNode {
  return <div>{props.children}</div>;
}

type ClueButtonProps = { hasFocus: boolean; onPress: () => void; title: string };

type ClueRowProps = {
  badge: string;
  hasFocus: boolean;
  html: string;
  onPress: (() => void) | null;
  title: string;
  tone: ClueTone;
};

type ClueRowsProps = { children: ReactNode };
