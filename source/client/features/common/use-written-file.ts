import { useEffect, useState } from 'react';
import type { DownloadFile } from '#source/client/design-system/download-button';
import { ignoreFailure } from '#source/client/controls/elements';
import { DownloadStage } from '#source/client/design-system/download-button';

const working: DownloadFile = { stage: DownloadStage.WORKING };

export function useWrittenFile(source: FileSource | null): WrittenFile {
  const [request, setRequest] = useState({ source });
  const [written, setWritten] = useState<Written>({ file: working, request });
  if (request.source !== source) {
    setRequest({ source });
  }
  useEffect(() => {
    const writing = { address: '', control: new AbortController() };
    const { signal } = writing.control;
    const write = async (wanted: FileSource): Promise<void> => {
      try {
        const { name, type } = wanted;
        const file = new File([await wanted.write(signal)], name, { type });
        if (!signal.aborted) {
          writing.address = URL.createObjectURL(file);
          setWritten({
            file: { address: writing.address, name, stage: DownloadStage.READY },
            request,
          });
        }
      } catch {
        if (!signal.aborted) {
          setWritten({ file: { stage: DownloadStage.FAILED }, request });
          wanted.onFailure?.();
        }
      }
    };
    if (request.source != null) {
      write(request.source).catch(ignoreFailure);
    }
    return (): void => {
      writing.control.abort();
      URL.revokeObjectURL(writing.address);
    };
  }, [request]);
  return {
    file: written.request === request ? written.file : working,
    onRetry: () => setRequest({ source }),
  };
}

type FileRequest = { source: FileSource | null };

export type FileSource = {
  name: string;
  onFailure?: () => void;
  type: string;
  write: (signal: AbortSignal) => Promise<BlobPart>;
};

type Written = { file: DownloadFile; request: FileRequest };

type WrittenFile = { file: DownloadFile; onRetry: () => void };
