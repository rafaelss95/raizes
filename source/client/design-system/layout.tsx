import type { ReactNode } from 'react';
import '#source/client/design-system/layout.css';

export enum Space {
  LARGE = 'large',
  MEDIUM = 'medium',
  SMALL = 'small',
}

export enum Alignment {
  START = 'start',
}

export function Box(props: BoxProps): ReactNode {
  return <div>{props.children}</div>;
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

type BoxProps = { children: ReactNode };

type StackProps = {
  align?: Alignment | undefined;
  children: ReactNode;
  gap?: Space | undefined;
  part?: string | undefined;
};
