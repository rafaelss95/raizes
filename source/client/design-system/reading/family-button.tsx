import type { ReactNode } from 'react';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export function FamilyButton(props: FamilyButtonProps): ReactNode {
  const button = useStyleProperties<HTMLButtonElement>({
    '--color': props.color,
    '--order': String(props.order),
  });
  return (
    <button
      aria-pressed={props.isPressed}
      className="fan-family"
      data-grandparent={props.personId}
      ref={button}
      type="button"
    >
      {props.children}
      <i className="fan-family-mark" />
    </button>
  );
}

type FamilyButtonProps = {
  children: string;
  color: string;
  isPressed: boolean;
  order: number;
  personId: string;
};
