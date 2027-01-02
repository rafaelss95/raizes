import type { ReactNode } from 'react';
import { createElement } from 'react';
import '#source/client/design-system/typography.css';

export enum TextSize {
  SIZE_13 = '13',
  SIZE_13_5 = '13-5',
  SIZE_14 = '14',
  SIZE_15 = '15',
  SIZE_16 = '16',
  SIZE_17 = '17',
  SIZE_20 = '20',
}

export enum TextTone {
  SOFT = 'soft',
}

export enum TextWeight {
  BOLD = 'bold',
  SEMIBOLD = 'semibold',
}

export enum TextFont {
  SERIF = 'serif',
}

export enum Leading {
  COMPACT = 'compact',
  READING = 'reading',
  SNUG = 'snug',
  TIGHT = 'tight',
}

export enum HeadingLevel {
  THREE = 'h3',
}

export function Heading(props: HeadingProps): ReactNode {
  return <TextElement element={props.level} look={props} />;
}

export function Paragraph(props: TextProps): ReactNode {
  return <TextElement element="p" look={props} />;
}

export function Text(props: TextProps): ReactNode {
  return <TextElement element="span" look={props} />;
}

export function Time(props: TimeProps): ReactNode {
  return <TextElement element="time" look={props} moment={props.moment} />;
}

function TextElement({ element, look, moment }: TextElementProps): ReactNode {
  return createElement(
    element,
    {
      className: 'text',
      'data-font': look.font,
      'data-leading': look.leading,
      'data-part': look.part,
      'data-size': look.size,
      'data-tone': look.tone,
      'data-weight': look.weight,
      dateTime: moment,
    },
    look.children,
  );
}

type HeadingPlace = { level: HeadingLevel };

type HeadingProps = HeadingPlace & TextProps;

type TextElementProps = { element: string; look: TextProps; moment?: string | undefined };

type TextProps = {
  children: ReactNode;
  font?: TextFont | undefined;
  leading?: Leading | undefined;
  part?: string | undefined;
  size?: TextSize | undefined;
  tone?: TextTone | undefined;
  weight?: TextWeight | undefined;
};

type TimeMoment = { moment: string };

type TimeProps = TextProps & TimeMoment;
