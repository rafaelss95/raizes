import type { ReactNode } from 'react';
import type { SharePicture } from '#source/client/features/export/use-share-card';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { DownloadButton, DownloadStage } from '#source/client/design-system/download-button';
import { pageCopy } from '#source/client/texts/page-texts';

const saveTexts = {
  [DownloadStage.FAILED]: pageCopy.saveImage,
  [DownloadStage.READY]: pageCopy.saveImage,
  [DownloadStage.WORKING]: pageCopy.saveImage,
} satisfies Record<DownloadStage, string>;

export function ImageFoot({ card }: ImageFootProps): ReactNode {
  return (
    <>
      <DownloadButton
        file={
          card == null
            ? { stage: DownloadStage.WORKING }
            : { address: card.address, name: card.name, stage: DownloadStage.READY }
        }
        look={card?.handleSend == null ? ButtonLook.PRIMARY : ButtonLook.PLAIN}
        texts={saveTexts}
      />
      {card?.handleSend == null ? null : (
        <Button look={ButtonLook.PRIMARY} onPress={card.handleSend}>
          {pageCopy.sendImage}
        </Button>
      )}
    </>
  );
}

type ImageFootProps = { card: SharePicture | null };
