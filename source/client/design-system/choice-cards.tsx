import type { ReactNode, Ref } from 'react';
import '#source/client/design-system/choice-cards.css';

function ChoiceCard(props: ChoiceCardProps): ReactNode {
  return (
    <button
      aria-expanded={props.isOpen}
      className="choice"
      data-empty={props.note == null ? true : undefined}
      data-part="choice-card"
      onClick={props.onPress}
      ref={props.ref}
      type="button"
    >
      {props.picture}
      <b className="choice-name">{props.name}</b>
      {props.note == null ? null : <small className="choice-change">{props.note}</small>}
    </button>
  );
}

function ChoiceCardsRoot(props: ChoiceCardsProps): ReactNode {
  return <div className="choices">{props.children}</div>;
}

function EmptyPicture(props: EmptyPictureProps): ReactNode {
  return (
    <span aria-hidden="true" className="monogram">
      {props.children}
    </span>
  );
}

export const ChoiceCards = {
  Card: ChoiceCard,
  Empty: EmptyPicture,
  Root: ChoiceCardsRoot,
} as const;

type CardPress = { isOpen: boolean; onPress: () => void; ref?: Ref<HTMLButtonElement> };

type CardText = { name: string; note: string | null; picture: ReactNode };

type ChoiceCardProps = CardPress & CardText;

type ChoiceCardsProps = { children: ReactNode };

type EmptyPictureProps = { children: string };
