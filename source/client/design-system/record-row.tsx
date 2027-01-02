import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const RecordRow = { Item, Root };

function Item(props: RecordRowItemProps): ReactNode {
  const content = (
    <>
      <span className="journal-head">
        <Words className="journal-name" tag={WordsTag.NAME}>
          {props.title}
        </Words>
        {props.chip}
      </span>
      <span>{props.text}</span>
      {props.details.map(([label, detail]) =>
        detail.length === 0 ? null : (
          <small className="journal-detail" key={label}>
            <Words tag={WordsTag.NAME}>{label}:</Words> {detail}
          </small>
        ),
      )}
    </>
  );
  return (
    <li className="journal-item">
      {props.onPress == null ? (
        <div className="journal-row">
          {content}
          {props.children}
        </div>
      ) : (
        <button className="journal-row" data-pressable onClick={props.onPress} type="button">
          {content}
        </button>
      )}
    </li>
  );
}

function Root(props: RecordRowProps): ReactNode {
  return <ul className="journal-rows">{props.children}</ul>;
}

type RecordRowItemProps = {
  children?: ReactNode;
  chip: ReactNode;
  details: ReadonlyArray<readonly [string, string]>;
  onPress: (() => void) | null;
  text: string;
  title: string;
};

type RecordRowProps = { children: ReactNode };
