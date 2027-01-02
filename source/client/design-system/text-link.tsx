import type { ReactNode } from 'react';

export function TextLink(props: TextLinkProps): ReactNode {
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

type TextLinkProps = {
  address: string;
  children: ReactNode;
  menuTarget?: string | undefined;
  onPress: () => void;
};
