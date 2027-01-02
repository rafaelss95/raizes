import type { ReactNode } from 'react';
import { LevelName } from '#source/client/design-system/level-line';
import '#source/client/design-system/number-lines.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function LargeNumber(props: NumberTextProps): ReactNode {
  return (
    <Words className="ancestor-number" tag={WordsTag.NAME}>
      {props.children}
    </Words>
  );
}

function NumberLine(props: NumberLineProps): ReactNode {
  return (
    <li className="ancestor-line">
      <Words className="ancestor-line-number" tag={WordsTag.NAME}>
        {props.number}
      </Words>
      <span className="ancestor-line-steps">
        {props.children}
        {props.doubt == null ? null : (
          <span className="ancestor-line-doubt">
            <span aria-hidden="true" className="dashed-line" />
            {props.doubt}
          </span>
        )}
      </span>
    </li>
  );
}

function NumberLinesRoot(props: NumberTextProps): ReactNode {
  return <ul className="ancestor-lines">{props.children}</ul>;
}

function NumberLinesTitle(props: NumberLinesTitleProps): ReactNode {
  return (
    <div className="ancestor-lines-title">
      <LevelName>{props.children}</LevelName>
      {props.badge == null ? null : (
        <span aria-hidden="true" className="repeated-badge">
          {props.badge}
        </span>
      )}
    </div>
  );
}

export const NumberLines = {
  Line: NumberLine,
  Root: NumberLinesRoot,
  Title: NumberLinesTitle,
} as const;

type NumberLineProps = { children: ReactNode; doubt: ReactNode; number: ReactNode };

type NumberLinesTitleProps = { badge: string | null; children: ReactNode };

type NumberTextProps = { children: ReactNode };
