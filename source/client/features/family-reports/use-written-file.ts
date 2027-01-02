import { useEffect, useState } from 'react';
import type { DownloadFile } from '#source/client/design-system/download-button';
import type { Report } from '#source/client/scenes/family-reports/report-types';
import { neededFile } from '#source/client/app/lazy-parts';
import { ignoreFailure } from '#source/client/controls/elements';
import { DownloadStage } from '#source/client/design-system/download-button';
import { reportFileName } from '#source/client/texts/family-reports-texts';

const PDF_TYPE = 'application/pdf';
const working: DownloadFile = { stage: DownloadStage.WORKING };

export function useWrittenFile(report: Report): WrittenFile {
  const [request, setRequest] = useState({ report });
  const [written, setWritten] = useState<Written>({ file: working, request });
  if (request.report !== report) {
    setRequest({ report });
  }
  useEffect(() => {
    const writing = { address: '', isNeeded: true };
    const finish = (file: DownloadFile): void => {
      if (writing.isNeeded) {
        setWritten({ file, request });
      }
    };
    const write = async (): Promise<void> => {
      try {
        const bytes = await neededFile(request.report.write);
        if (writing.isNeeded) {
          const name = reportFileName(request.report.title);
          const file = new File([new Uint8Array(bytes)], name, { type: PDF_TYPE });
          writing.address = URL.createObjectURL(file);
          finish({ address: writing.address, name: file.name, stage: DownloadStage.READY });
        }
      } catch {
        finish({ stage: DownloadStage.FAILED });
      }
    };
    write().catch(ignoreFailure);
    return (): void => {
      writing.isNeeded = false;
      URL.revokeObjectURL(writing.address);
    };
  }, [request]);
  return {
    file: written.request === request ? written.file : working,
    onRetry: () => setRequest({ report }),
  };
}

type WriteRequest = { report: Report };

type Written = { file: DownloadFile; request: WriteRequest };

type WrittenFile = { file: DownloadFile; onRetry: () => void };
