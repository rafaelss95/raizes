import type { ReactNode } from 'react';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export enum CardState {
  AWAY = 'away',
  DIMMED = 'dimmed',
  MATCHED = 'filter-hit',
  ON_THE_WAY = 'on-the-way',
  PLACEHOLDER = 'placeholder',
  SELECTED = 'selected',
  START = 'start-person',
  UNPROVEN = 'unproven',
}

export enum CardShape {
  MINI = 'mini',
  PLAQUE = 'plaque',
  POINT = 'point',
}

const shapeClasses = {
  [CardShape.MINI]: 'mini point',
  [CardShape.PLAQUE]: 'plaque',
  [CardShape.POINT]: 'point',
} satisfies Record<CardShape, string>;

export function TreeCard(props: TreeCardProps): ReactNode {
  const card = useStyleProperties<HTMLDivElement>({ left: props.left, top: props.top });
  return (
    <div
      aria-description={props.description}
      aria-label={props.label}
      className={['card', shapeClasses[props.shape], ...props.states].join(' ')}
      data-family-side={props.familySide}
      data-id={props.id}
      data-level={props.level}
      data-part="card"
      data-side={props.side}
      ref={card}
      role="button"
      tabIndex={0}
      title={props.title}
    >
      {props.children}
    </div>
  );
}

type CardPlace = { left: string; top: string };

type CardRecord = {
  familySide: string;
  id: string;
  level: string | undefined;
  side: string;
  title: string;
};

type TreeCardDetails = {
  children: ReactNode;
  description: string | undefined;
  label: string;
  shape: CardShape;
  states: ReadonlyArray<CardState>;
};

type TreeCardProps = CardPlace & CardRecord & TreeCardDetails;
