import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { CardFlag } from '#source/client/design-system/tree/card-parts';
import { birthOrigin } from '#source/client/family/birth-origin';
import { originCopy } from '#source/client/texts/origin-texts';
import { flagPicture } from '#source/client/tree/card-flag';

export function OriginFlag({ person }: OriginFlagProps): ReactNode {
  const origin = birthOrigin(person);
  return origin == null ? null : (
    <CardFlag
      isProbable={origin.isProbable}
      picture={flagPicture(origin)}
      state={origin.state}
      title={originCopy.sentence(origin)}
    />
  );
}

type OriginFlagProps = { person: Person };
