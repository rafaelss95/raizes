import type { ReactNode } from 'react';
import type { ShareColor } from '#source/client/design-system/share-color';
import { ForwardIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/share.css';

export function ShareHeading(props: ShareHeadingProps): ReactNode {
  return (
    <h3 className="question-title share-heading">
      <span>{props.children}</span>
      <SharePercent>{props.percent}</SharePercent>
    </h3>
  );
}

export function SharePercent(props: SharePercentProps): ReactNode {
  return <span className="share-percent">{props.children}</span>;
}

export function ShareSummary(props: SharesProps): ReactNode {
  return <div className="share-summary">{props.children}</div>;
}

function Arrow(): ReactNode {
  return (
    <span className="share-arrow">
      <ForwardIcon />
    </span>
  );
}

function Band(props: BandProps): ReactNode {
  const { color, name, onPress, percent } = props;
  if (onPress == null) {
    return (
      <div className="share-band" data-color={color}>
        <b className="share-band-name">{name}</b>
        <SharePercent>{percent}</SharePercent>
      </div>
    );
  }
  return (
    <button className="share-band" data-color={color} onClick={onPress} type="button">
      <b className="share-band-name">{name}</b>
      <SharePercent>{percent}</SharePercent>
      <Arrow />
    </button>
  );
}

function Bands(props: SharesProps): ReactNode {
  return <div className="share-bands">{props.children}</div>;
}

function Dot(props: DotProps): ReactNode {
  return <span aria-hidden="true" className="share-dot" data-color={props.color} />;
}

function Group(props: SharesProps): ReactNode {
  return <section>{props.children}</section>;
}

function Legend(props: SharesProps): ReactNode {
  return <ul className="share-legend">{props.children}</ul>;
}

function LegendItem(props: ShareProps): ReactNode {
  return (
    <li className="share-legend-item">
      <Dot color={props.color} />
      <span>{props.name}</span>
      <b className="share-percent">{props.percent}</b>
    </li>
  );
}

function Row(props: RowProps): ReactNode {
  return (
    <li className="suggestion-item">
      <button className="share-row" onClick={props.onPress} type="button">
        <Dot color={props.color} />
        <span>
          <b className="share-row-name">{props.name}</b>
          {props.detail.length === 0 ? null : (
            <small className="share-row-detail">{props.detail}</small>
          )}
        </span>
        <SharePercent>{props.percent}</SharePercent>
        <Arrow />
      </button>
    </li>
  );
}

function Rows(props: SharesProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

export const ShareList = { Band, Bands, Group, Legend, LegendItem, Row, Rows } as const;

type BandPress = { onPress?: () => void };

type BandProps = BandPress & ShareProps;

type DotProps = { color: ShareColor };

type RowProps = RowText & ShareProps;

type RowText = { detail: string; onPress: () => void };

type ShareHeadingProps = SharePercentProps & ShareText;

type ShareName = { name: string; percent: string };

type SharePercentProps = { children: string };

type ShareProps = DotProps & ShareName;

type ShareText = { percent: string };

type SharesProps = { children: ReactNode };
