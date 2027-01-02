import type { ReactNode } from 'react';
import type { Recollection } from '#source/client/recollections/recollections';
import { AvatarGroup } from '#source/client/design-system/avatar-group';
import { Monogram } from '#source/client/features/common/monogram';

export function RecollectionFaces({ recollection }: RecollectionFacesProps): ReactNode {
  return (
    <AvatarGroup>
      {recollection.people.map((id) => (
        <Monogram key={id} personId={id} />
      ))}
    </AvatarGroup>
  );
}

type RecollectionFacesProps = { recollection: Recollection };
