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
  SIZE_19 = '19',
  SIZE_20 = '20',
  SIZE_23 = '23',
}

export enum TextFace {
  STORY = 'story',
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
  EVEN = 'even',
  READING = 'reading',
  ROOMY = 'roomy',
  SNUG = 'snug',
  TIGHT = 'tight',
}

export enum HeadingLevel {
  THREE = 'h3',
}

export enum WordsTag {
  HEADING_3 = 'h3',
  HEADING_4 = 'h4',
  NAME = 'b',
  NOTE = 'small',
  PARAGRAPH = 'p',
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

export function Words(props: WordsProps): ReactNode {
  return createElement(
    props.tag,
    {
      'aria-live': props.isLive === true ? 'polite' : undefined,
      className: props.className,
      'data-part': props.part,
      id: props.id,
      role: props.role,
    },
    props.children,
  );
}

function TextElement({ element, look, moment }: TextElementProps): ReactNode {
  return createElement(
    element,
    {
      className: 'text',
      'data-face': look.face,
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
  face?: TextFace | undefined;
  font?: TextFont | undefined;
  leading?: Leading | undefined;
  part?: string | undefined;
  size?: TextSize | undefined;
  tone?: TextTone | undefined;
  weight?: TextWeight | undefined;
};

type TimeMoment = { moment: string };

type TimeProps = TextProps & TimeMoment;

type WordsProps = {
  children: ReactNode;
  className?: string | undefined;
  id?: string | undefined;
  isLive?: boolean | undefined;
  part?: string | undefined;
  role?: string | undefined;
  tag: WordsTag;
};
