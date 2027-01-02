import type { ReactNode } from 'react';
import type { Recollection } from '#source/client/recollections/recollections';
import { AvatarGroup } from '#source/client/design-system/avatar-group';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';

export function RecollectionFaces({ recollection }: RecollectionFacesProps): ReactNode {
  return (
    <AvatarGroup>
      {recollection.people.map((id) => (
        <FamilyMonogram key={id} personId={id} />
      ))}
    </AvatarGroup>
  );
}

type RecollectionFacesProps = { recollection: Recollection };
