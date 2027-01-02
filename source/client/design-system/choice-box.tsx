import type { ReactNode } from 'react';
import { useId, useLayoutEffect, useRef } from 'react';
import { ChosenShare } from '#source/client/design-system/chosen-share';
import '#source/client/design-system/choice-box.css';

export function ChoiceBox(props: ChoiceBoxProps): ReactNode {
  const { share } = props;
  const box = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (box.current != null) {
      box.current.indeterminate = share === ChosenShare.SOME;
    }
  }, [share]);
  return (
    <input
      aria-label={props.label}
      checked={share === ChosenShare.ALL}
      className="book-choice-box"
      id={props.id}
      onChange={props.onTurn}
      ref={box}
      type="checkbox"
    />
  );
}

export function HeldChoiceBox(props: HeldChoiceBoxProps): ReactNode {
  const id = useId();
  return (
    <label className="book-choice-hold field-label" htmlFor={id}>
      <ChoiceBox id={id} label={props.label} onTurn={props.onTurn} share={props.share} />
    </label>
  );
}

type ChoiceBoxProps = {
  id: string;
  label?: string | undefined;
  onTurn: () => void;
  share: ChosenShare;
};

type HeldChoiceBoxProps = { label: string; onTurn: () => void; share: ChosenShare };
