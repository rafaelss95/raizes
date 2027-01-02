import type { ReactNode } from 'react';
import { useId } from 'react';
import type { ChosenShare } from '#source/client/design-system/chosen-share';
import { ChoiceBox, HeldChoiceBox } from '#source/client/design-system/choice-box';
import { RowText } from '#source/client/design-system/choice-row';
import { ForwardIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/picked-list.css';

function Group(props: PickedGroupProps): ReactNode {
  return (
    <section className="picked-group" data-part="picked-group">
      <div className="picked-group-head">
        <button
          aria-expanded={props.isOpen}
          className="picked-group-name"
          onClick={props.onOpen}
          type="button"
        >
          <span className="picked-group-chevron">
            <ForwardIcon size={20} />
          </span>
          <RowText detail={props.detail} name={props.name} />
        </button>
        <HeldChoiceBox label={props.boxLabel} onTurn={props.onTurn} share={props.share} />
      </div>
      <div>{props.children}</div>
    </section>
  );
}

function Item(props: PickedItemProps): ReactNode {
  const id = useId();
  return (
    <label className="field-label picked-item" data-part="picked-item" htmlFor={id}>
      {props.picture}
      <RowText detail={props.detail} name={props.name} />
      <ChoiceBox id={id} onTurn={props.onTurn} share={props.share} />
    </label>
  );
}

export const PickedList = { Group, Item };

type PickedContent = { detail: string; name: string; onTurn: () => void; share: ChosenShare };

type PickedGroupParts = {
  boxLabel: string;
  children: ReactNode;
  isOpen: boolean;
  onOpen: () => void;
};

type PickedGroupProps = PickedContent & PickedGroupParts;

type PickedItemProps = PickedContent & PickedPicture;

type PickedPicture = { picture: ReactNode };
