import type { ReactNode } from 'react';
import type { AvatarSize } from '#source/client/design-system/avatar';
import { Avatar } from '#source/client/design-system/avatar';
import { familySideColor } from '#source/client/family/family-side';
import { personOf } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { photoAddress } from '#source/client/photos/person-photos';

export function Monogram(props: MonogramProps): ReactNode {
  return (
    <Avatar
      color={familySideColor(props.personId)}
      letters={props.letters ?? initials(personOf(props.personId).name)}
      name={props.personId}
      photo={props.letters == null ? photoAddress(props.personId) : null}
      size={props.size}
    >
      {props.decoration}
    </Avatar>
  );
}

type MonogramProps = {
  decoration?: ReactNode;
  letters?: string | undefined;
  personId: string;
  size?: AvatarSize | undefined;
};
