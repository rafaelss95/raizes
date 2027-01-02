import type { ReactNode } from 'react';
import { createElement } from 'react';
import '#source/client/design-system/typography.css';

export enum TextSize {
  SIZE_13 = '13',
  SIZE_14 = '14',
  SIZE_15 = '15',
  SIZE_16 = '16',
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

export enum Leading {
  EVEN = 'even',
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

function TextElement({ element, look }: TextElementProps): ReactNode {
  return createElement(
    element,
    {
      className: 'text',
      'data-face': look.face,
      'data-leading': look.leading,
      'data-part': look.part,
      'data-size': look.size,
      'data-tone': look.tone,
      'data-weight': look.weight,
    },
    look.children,
  );
}

type HeadingPlace = { level: HeadingLevel };

type HeadingProps = HeadingPlace & TextProps;

type TextElementProps = { element: string; look: TextProps };

type TextProps = {
  children: ReactNode;
  face?: TextFace | undefined;
  leading?: Leading | undefined;
  part?: string | undefined;
  size?: TextSize | undefined;
  tone?: TextTone | undefined;
  weight?: TextWeight | undefined;
};
