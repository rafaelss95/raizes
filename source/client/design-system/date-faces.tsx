import type { ReactNode } from 'react';
import { Fragment } from 'react';
import '#source/client/design-system/date-item.css';

export enum PortraitCount {
  COUPLE = 'couple',
  ONE = 'one',
}

export function CardFace(props: CardFaceProps): ReactNode {
  return (
    <>
      {props.lead.length === 0 ? null : <em className="memory-lead">{props.lead}</em>}
      <b className="memory-title">{props.title}</b>
      <small className="memory-detail">{props.detail}</small>
      <Caution text={props.caution} />
    </>
  );
}

export function PortraitFace(props: PortraitFaceProps): ReactNode {
  return (
    <>
      {props.portrait}
      <b className="figure-name">{props.title}</b>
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
        <b className="who-name">{props.name}</b>
        <small className="who-detail">{props.note}</small>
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
