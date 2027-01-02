import type { ReactNode } from 'react';

export function AddressLink(props: AddressLinkProps): ReactNode {
  return (
    <a
      data-menu-target={props.menuTarget}
      href={props.address}
      onClick={(event) => {
        event.preventDefault();
        props.onPress();
      }}
    >
      {props.children}
    </a>
  );
}

type AddressLinkProps = {
  address: string;
  children: ReactNode;
  menuTarget?: string | undefined;
  onPress: () => void;
};
