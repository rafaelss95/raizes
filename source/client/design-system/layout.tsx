import type { ReactNode } from 'react';
import '#source/client/design-system/layout.css';

export enum Space {
  BROAD = 'broad',
  LARGE = 'large',
  MEDIUM = 'medium',
  ROOMY = 'roomy',
  SMALL = 'small',
  TIGHT = 'tight',
}

export enum Alignment {
  START = 'start',
}

export function Band(props: BandProps): ReactNode {
  return <div className="band">{props.children}</div>;
}

export function Box(props: BoxProps): ReactNode {
  return <div>{props.children}</div>;
}

export function EndRow(props: EndRowProps): ReactNode {
  return <div className="end-row">{props.children}</div>;
}

export function Stack(props: StackProps): ReactNode {
  return (
    <div
      className="stack"
      data-align={props.align}
      data-gap={props.gap ?? Space.MEDIUM}
      data-part={props.part}
    >
      {props.children}
    </div>
  );
}

type BandProps = { children: ReactNode };

type BoxProps = { children: ReactNode };

type EndRowProps = { children: ReactNode };

type StackProps = {
  align?: Alignment | undefined;
  children: ReactNode;
  gap?: Space | undefined;
  part?: string | undefined;
};
