import type { ReactNode } from 'react';
import type { SharePicture } from '#source/client/features/export/use-share-card';
import { ArrivingPicture } from '#source/client/design-system/arriving-picture';
import { pageCopy } from '#source/client/texts/page-texts';

export function ImageBody({ card }: ImageBodyProps): ReactNode {
  return (
    <ArrivingPicture
      height={1350}
      hint={pageCopy.shareHint}
      picture={card}
      width={1080}
    />
  );
}

type ImageBodyProps = { card: SharePicture | null };
