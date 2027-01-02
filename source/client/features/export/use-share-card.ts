import { useEffect, useState } from 'react';
import { pageAction } from '#source/client/app/page-actions';
import { canSendFile, sendFile } from '#source/client/app/sent-file';
import { ignoreFailure } from '#source/client/controls/elements';
import { firstName, normalizedText } from '#source/client/family/names';
import { drawnShareCard } from '#source/client/scenes/share/share-card';
import { shareCopy, shareFileName, shareImageAlt } from '#source/client/texts/share-texts';

const IMAGE_TYPE = 'image/png';
const SPACE_PATTERN = /\s+/gu;

export function useShareCard(id: string | null, onFailure: () => void): SharePicture | null {
  const [drawn, setDrawn] = useState<DrawnPicture | null>(null);
  const [failure] = useState(() => ({ tell: onFailure }));
  useEffect(() => {
    const drawing = { isWanted: id != null };
    const draw = async (personId: string): Promise<void> => {
      try {
        const picture = await sharePicture(personId);
        if (drawing.isWanted) {
          setDrawn({ id: personId, picture });
        }
      } catch {
        if (drawing.isWanted) {
          pageAction('showNotice')(shareCopy.drawingFailure);
          failure.tell();
        }
      }
    };
    if (id != null) {
      draw(id).catch(ignoreFailure);
    }
    return (): void => {
      drawing.isWanted = false;
    };
  }, [failure, id]);
  return drawn?.id === id ? drawn.picture : null;
}

function pictureOf(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, IMAGE_TYPE);
  });
}

function senderOf(file: File, sentence: string): (() => void) | null {
  return canSendFile(file)
    ? (): void => {
        sendFile(file, { text: `${sentence}.` }).catch(() =>
          pageAction('showNotice')(shareCopy.shareFailure),
        );
      }
    : null;
}

async function sharePicture(id: string): Promise<SharePicture> {
  const { canvas, sentence } = await drawnShareCard(id);
  const picture = await pictureOf(canvas);
  const name = shareFileName(normalizedText(firstName(id)).replaceAll(SPACE_PATTERN, '-'));
  return {
    address: canvas.toDataURL(IMAGE_TYPE),
    description: shareImageAlt(sentence),
    handleSend:
      picture == null ? null : senderOf(new File([picture], name, { type: IMAGE_TYPE }), sentence),
    name,
  };
}

type DrawnPicture = { id: string; picture: SharePicture };

export type SharePicture = {
  address: string;
  description: string;
  handleSend: (() => void) | null;
  name: string;
};
