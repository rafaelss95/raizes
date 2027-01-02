import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import type { BarSegment } from '#source/client/design-system/segment-bar';
import '#source/client/design-system/meter-list.css';
import { SegmentBar } from '#source/client/design-system/segment-bar';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum MeterSide {
  FIRST = 'first',
  SECOND = 'second',
}

function MeterListRoot(props: MeterListProps): ReactNode {
  return <ul className="meter-list">{props.children}</ul>;
}

function MeterListItem(props: MeterListItemProps): ReactNode {
  const item = useRef<HTMLLIElement>(null);
  const { isChosen } = props;
  useEffect(() => {
    if (isChosen) {
      item.current?.scrollIntoView({ block: 'center' });
    }
  }, [isChosen]);
  return (
    <li
      className="meter-list-item"
      data-chosen={isChosen ? 'true' : undefined}
      data-part="meter-list-item"
      ref={item}
    >
      <div className="meter-list-line">
        <Words className="meter-list-title" tag={WordsTag.NAME}>
          {props.title}
        </Words>
        <span className="meter-list-count">{props.count}</span>
      </div>
      <div className="meter-list-halves">{props.children}</div>
    </li>
  );
}

function MeterListHalf(props: MeterListHalfProps): ReactNode {
  return (
    <div className="meter-list-half">
      <SegmentBar segments={props.segments} />
      <Words className="meter-list-text" tag={WordsTag.NOTE}>
        <b className="meter-list-side" data-side={props.side}>
          {props.label}
        </b>{' '}
        {props.text}
        {props.note == null ? null : (
          <>
            {' '}
            <i className="meter-list-note">{props.note}</i>
          </>
        )}
      </Words>
    </div>
  );
}

export const MeterList = { Half: MeterListHalf, Item: MeterListItem, Root: MeterListRoot } as const;

type MeterListHalfProps = {
  label: string;
  note: string | null;
  segments: ReadonlyArray<BarSegment>;
  side: MeterSide;
  text: string;
};

type MeterListItemProps = { children: ReactNode; count: string; isChosen: boolean; title: string };

type MeterListProps = { children: ReactNode };
