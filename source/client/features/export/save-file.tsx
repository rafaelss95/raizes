import type { ReactNode } from 'react';
import type { DownloadFile } from '#source/client/design-system/download-button';
import { DownloadButton, DownloadStage } from '#source/client/design-system/download-button';

export function SaveFile({ file, texts: { ready, working } }: SaveFileProps): ReactNode {
  return (
    <DownloadButton
      file={file}
      texts={{
        [DownloadStage.FAILED]: working,
        [DownloadStage.READY]: ready,
        [DownloadStage.WORKING]: working,
      }}
    />
  );
}

type SaveFileProps = { file: DownloadFile; texts: SaveTexts };

type SaveTexts = { ready: string; working: string };
