import type { ReactNode } from 'react';

export function DownloadLink(props: DownloadLinkProps): ReactNode {
  return (
    <a
      className="button primary"
      download={props.name}
      href={props.address}
      onClick={props.onPress}
    >
      {props.children}
    </a>
  );
}

type DownloadLinkProps = {
  address: string;
  children: ReactNode;
  name: string;
  onPress: () => void;
};
