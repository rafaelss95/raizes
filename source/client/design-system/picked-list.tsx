import type { ReactNode } from 'react';
import { useId } from 'react';
import type { ChosenShare } from '#source/client/design-system/chosen-share';
import { Pressable } from '#source/client/design-system/button';
import { ChoiceBox, HeldChoiceBox } from '#source/client/design-system/choice-box';
import { RowText } from '#source/client/design-system/choice-row';
import '#source/client/design-system/picked-list.css';
import { ForwardIcon } from '#source/client/design-system/icon';

function Group(props: PickedGroupProps): ReactNode {
  return (
    <section className="picked-group" data-part="picked-group">
      <div className="picked-group-head">
        <Pressable className="picked-group-name" isExpanded={props.isOpen} onPress={props.onOpen}>
          <span className="picked-group-chevron">
            <ForwardIcon size={20} />
          </span>
          <RowText detail={props.detail} name={props.name} />
        </Pressable>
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
