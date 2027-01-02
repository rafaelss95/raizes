import type { ReactNode } from 'react';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export enum AvatarSize {
  LARGE = 'large',
  USUAL = 'usual',
}

const sizeClasses = {
  [AvatarSize.LARGE]: 'larger monogram',
  [AvatarSize.USUAL]: 'monogram',
} satisfies Record<AvatarSize, string>;

export function Avatar(props: AvatarProps): ReactNode {
  const ring = useStyleProperties<HTMLSpanElement>({ '--color': props.color });
  return (
    <span
      aria-hidden="true"
      className={sizeClasses[props.size ?? AvatarSize.USUAL]}
      data-part="avatar"
      ref={ring}
    >
      {props.letters}
      {props.photo == null ? null : <Photo address={props.photo} />}
      {props.children}
    </span>
  );
}

function Photo(props: PhotoProps): ReactNode {
  const photo = useStyleProperties<HTMLSpanElement>({
    'background-image': `url('${props.address}')`,
  });
  return <span className="person-photo" data-part="person-photo" ref={photo} />;
}

type AvatarProps = {
  children?: ReactNode;
  color: string;
  letters: string;
  photo?: string | null | undefined;
  size?: AvatarSize | undefined;
};

type PhotoProps = { address: string };
