import { useEffect, useMemo } from 'react';
import type { FileSource } from '#source/client/features/common/use-written-file';
import type {
  PaperSize,
  PrintModel,
  PrintSheet,
} from '#source/client/scenes/print-tree/print-types';
import { useStore } from '#source/client/app/use-store';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { drawPrints, printDesk, tellPrintFailure } from '#source/client/export/print-desk';
import { firstName, normalizedText } from '#source/client/family/names';
import { printFile, stopPrinting } from '#source/client/scenes/print-tree/print-file';
import { paperWidth } from '#source/client/scenes/print-tree/print-paper';
import { printFileName, printTexts } from '#source/client/texts/print-texts';

const PDF_TYPE = 'application/pdf';
const QUIET_IN_MILLISECONDS = 350;
const SPACE_PATTERN = /\s+/gu;

export function usePrintSource(isShown: boolean): FileSource | null {
  const { attempt, model, paper, sheets } = useStore(printDesk);
  const sheet = sheets.get(model)?.get(paper);
  useEffect((): (() => void) => {
    const drawing = new AbortController();
    if (isShown) {
      drawPrints(drawing.signal).catch(ignoreFailure);
    }
    return (): void => drawing.abort();
  }, [attempt, isShown]);
  return useMemo<FileSource | null>(
    () => (isShown && sheet != null ? printSource({ attempt, model, paper, sheet }) : null),
    [attempt, isShown, model, paper, sheet],
  );
}

async function pause(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, QUIET_IN_MILLISECONDS);
  });
}

function printSource({ model, paper, sheet }: PrintChoice): FileSource {
  const name = firstName(viewState.rootId);
  return {
    name: printFileName(model, paper, normalizedText(name).replaceAll(SPACE_PATTERN, '-')),
    onFailure: tellPrintFailure,
    type: PDF_TYPE,
    write: async (signal): Promise<BlobPart> => {
      await pause();
      signal.throwIfAborted();
      signal.addEventListener('abort', stopPrinting);
      return printFile(sheet, {
        paperWidth: paperWidth(sheet, paper),
        title: printTexts.fileTitle(model, name),
      });
    },
  };
}

type PrintChoice = { attempt: number; model: PrintModel; paper: PaperSize; sheet: PrintSheet };
