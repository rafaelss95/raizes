import type { ReactNode } from 'react';
import { ButtonLook, lookClasses } from '#source/client/design-system/button';
import '#source/client/design-system/download-button.css';

export enum DownloadStage {
  FAILED = 'failed',
  READY = 'ready',
  WORKING = 'working',
}

export function DownloadButton({ file, look, onRetry, texts }: DownloadButtonProps): ReactNode {
  const className = lookClasses[look ?? ButtonLook.PRIMARY];
  switch (file.stage) {
    case DownloadStage.FAILED:
      return onRetry == null ? (
        <WorkingButton className={className} text={texts.failed} />
      ) : (
        <button className={className} onClick={onRetry} type="button">
          {texts.failed}
        </button>
      );
    case DownloadStage.READY:
      return (
        <a className={className} data-file download={file.name} href={file.address}>
          {texts.ready}
        </a>
      );
    case DownloadStage.WORKING:
      return <WorkingButton className={className} text={texts.working} />;
  }
}

function WorkingButton({ className, text }: WorkingButtonProps): ReactNode {
  return (
    <button className={className} data-stage={DownloadStage.WORKING} disabled type="button">
      {text}
    </button>
  );
}

type DownloadButtonProps = {
  file: DownloadFile;
  look?: ButtonLook | undefined;
  onRetry?: (() => void) | undefined;
  texts: Readonly<Record<DownloadStage, string>>;
};

export type DownloadFile = ReadyFile | UnreadyFile;

type ReadyFile = { address: string; name: string; stage: DownloadStage.READY };

type UnreadyFile = { stage: DownloadStage.FAILED | DownloadStage.WORKING };

type WorkingButtonProps = { className: string; text: string };
