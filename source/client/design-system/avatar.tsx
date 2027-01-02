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
      data-monogram={props.name}
      data-part="avatar"
      ref={ring}
    >
      {props.letters}
      {props.photo == null ? null : <AvatarPhoto address={props.photo} />}
      {props.children}
    </span>
  );
}

export function AvatarPhoto(props: AvatarPhotoProps): ReactNode {
  const photo = useStyleProperties<HTMLSpanElement>({
    'background-image': `url('${props.address}')`,
  });
  return <span className="person-photo" data-part="person-photo" ref={photo} />;
}

type AvatarPhotoProps = { address: string };

type AvatarProps = {
  children?: ReactNode;
  color: string;
  letters: string;
  name?: string | undefined;
  photo?: string | null | undefined;
  size?: AvatarSize | undefined;
};
