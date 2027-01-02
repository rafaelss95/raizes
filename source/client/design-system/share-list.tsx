import type { ReactNode } from 'react';
import type { ShareColor } from '#source/client/design-system/share-color';
import { Pressable } from '#source/client/design-system/button';
import '#source/client/design-system/share.css';
import { ForwardIcon } from '#source/client/design-system/icon';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function ShareHeading(props: ShareHeadingProps): ReactNode {
  return (
    <Words className="question-title share-heading" tag={WordsTag.HEADING_3}>
      <span>{props.children}</span>
      <SharePercent>{props.percent}</SharePercent>
    </Words>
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
        <Words className="share-band-name" tag={WordsTag.NAME}>
          {name}
        </Words>
        <SharePercent>{percent}</SharePercent>
      </div>
    );
  }
  return (
    <button className="share-band" data-color={color} onClick={onPress} type="button">
      <Words className="share-band-name" tag={WordsTag.NAME}>
        {name}
      </Words>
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
      <Words className="share-percent" tag={WordsTag.NAME}>
        {props.percent}
      </Words>
    </li>
  );
}

function Row(props: RowProps): ReactNode {
  return (
    <li className="suggestion-item">
      <Pressable className="share-row" onPress={props.onPress}>
        <Dot color={props.color} />
        <span>
          <Words className="share-row-name" tag={WordsTag.NAME}>
            {props.name}
          </Words>
          {props.detail.length === 0 ? null : (
            <Words className="share-row-detail" tag={WordsTag.NOTE}>
              {props.detail}
            </Words>
          )}
        </span>
        <SharePercent>{props.percent}</SharePercent>
        <Arrow />
      </Pressable>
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
