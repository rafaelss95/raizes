import type { ReactNode } from 'react';
import { AvatarSize } from '#source/client/design-system/avatar';
import { Flower } from '#source/client/design-system/tree/flower';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { Monogram } from '#source/client/features/common/monogram';
import { inRem } from '#source/client/page/text-scale';

const flowerPixels = { large: 30, usual: 17 };
const flowerSizes = {
  [AvatarSize.LARGE]: inRem(flowerPixels.large),
  [AvatarSize.USUAL]: inRem(flowerPixels.usual),
} satisfies Record<AvatarSize, string>;

export function FamilyMonogram({ letters, personId, size }: FamilyMonogramProps): ReactNode {
  const flower = (
    <Flower moment={300} size={flowerSizes[size ?? AvatarSize.USUAL]} x="88%" y="14%" />
  );
  return (
    <Monogram
      decoration={isBirthdayToday(personId) ? flower : null}
      letters={letters}
      personId={personId}
      size={size}
    />
  );
}

type FamilyMonogramProps = { letters?: string | undefined; personId: string; size?: AvatarSize };
