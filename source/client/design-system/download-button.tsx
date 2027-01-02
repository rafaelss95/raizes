import type { ReactNode } from 'react';

export enum DownloadStage {
  FAILED = 'failed',
  READY = 'ready',
  WORKING = 'working',
}

export function DownloadButton({ file, onRetry, texts }: DownloadButtonProps): ReactNode {
  switch (file.stage) {
    case DownloadStage.FAILED:
      return (
        <button className="button primary" onClick={onRetry} type="button">
          {texts.failed}
        </button>
      );
    case DownloadStage.READY:
      return (
        <a className="button primary" data-file download={file.name} href={file.address}>
          {texts.ready}
        </a>
      );
    case DownloadStage.WORKING:
      return (
        <button className="button primary" disabled type="button">
          {texts.working}
        </button>
      );
  }
}

type DownloadButtonProps = {
  file: DownloadFile;
  onRetry: () => void;
  texts: Readonly<Record<DownloadStage, string>>;
};

export type DownloadFile = ReadyFile | UnreadyFile;

type ReadyFile = { address: string; name: string; stage: DownloadStage.READY };

type UnreadyFile = { stage: DownloadStage.FAILED | DownloadStage.WORKING };
