import type { ReactNode } from 'react';
import { Fragment } from 'react';
import '#source/client/design-system/date-item.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum PortraitCount {
  COUPLE = 'couple',
  ONE = 'one',
}

export function CardFace(props: CardFaceProps): ReactNode {
  return (
    <>
      {props.lead.length === 0 ? null : <em className="memory-lead">{props.lead}</em>}
      <Words className="memory-title" tag={WordsTag.NAME}>
        {props.title}
      </Words>
      <Words className="memory-detail" tag={WordsTag.NOTE}>
        {props.detail}
      </Words>
      <Caution text={props.caution} />
    </>
  );
}

export function PortraitFace(props: PortraitFaceProps): ReactNode {
  return (
    <>
      {props.portrait}
      <Words className="figure-name" tag={WordsTag.NAME}>
        {props.title}
      </Words>
      <em className="figure-note">{props.note}</em>
    </>
  );
}

export function RowFace(props: RowFaceProps): ReactNode {
  return (
    <>
      {props.day}
      <span className="row-portrait" data-count={props.portraitCount ?? PortraitCount.ONE}>
        {props.portrait}
      </span>
      <span className="who">
        <Words className="who-name" tag={WordsTag.NAME}>
          {props.name}
        </Words>
        <Words className="who-detail" tag={WordsTag.NOTE}>
          {props.note}
        </Words>
        <Caution text={props.caution ?? ''} />
      </span>
      {props.children}
    </>
  );
}

export function RowDay(props: RowDayProps): ReactNode {
  return <span className="day">{props.children}</span>;
}

export function RowTimes(props: RowTimesProps): ReactNode {
  return (
    <span className="remaining-time" data-part="remaining-time">
      {props.texts.map((text, index) => (
        <Fragment key={text}>
          {index === 0 ? null : ' '}
          <span className="remaining-part">{text}</span>
        </Fragment>
      ))}
    </span>
  );
}

function Caution(props: CautionProps): ReactNode {
  return props.text.length === 0 ? null : <span className="date-trust">{props.text}</span>;
}

type CardFaceProps = { caution: string; detail: string; lead: string; title: string };

type CautionProps = { text: string };

type PortraitFaceProps = { note: string; portrait: ReactNode; title: string };

type RowDayProps = { children: ReactNode };

type RowFaceProps = RowPortrait & RowTexts;

type RowPortrait = { portrait: ReactNode; portraitCount?: PortraitCount | undefined };

type RowTexts = {
  caution?: string | undefined;
  children: ReactNode;
  day: ReactNode;
  name: string;
  note: string;
};

type RowTimesProps = { texts: ReadonlyArray<string> };
