import { useCallback, useEffect, useRef, useState } from 'react';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { MarkedLine } from '#source/client/scenes/compare/compare-lines';
import type { ShownSheet } from '#source/client/scenes/compare/shown-sheet';
import { ignoreFailure } from '#source/client/controls/elements';
import { CompareSheet } from '#source/client/scenes/compare/compare-sheet';
import { PictureState } from '#source/client/scenes/documents/picture-state';

export function useSheetPicture(
  familyDocument: FamilyDocument,
  { marked, sheetIndex }: ShownSheet,
  onLine: (line: MarkedLine) => void,
): SheetPicture {
  const sheet = useRef<CompareSheet>(null);
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<PictureAnswer | null>(null);
  const openingKey = `${String(sheetIndex)} ${String(attempt)}`;
  const start = useCallback(
    (canvas: HTMLCanvasElement) => {
      const started = new CompareSheet(canvas, onLine);
      sheet.current = started;
      return (): void => started.close();
    },
    [onLine],
  );
  useEffect(() => sheet.current?.mark(marked), [marked]);
  useEffect(() => {
    const open = async (): Promise<void> => {
      const picture = await openedPicture(sheet.current, familyDocument, sheetIndex);
      if (picture != null) {
        setAnswer({ openingKey, picture });
      }
    };
    open().catch(ignoreFailure);
  }, [familyDocument, openingKey, sheetIndex]);
  return {
    picture: answer?.openingKey === openingKey ? answer.picture : PictureState.LOADING,
    retry: () => setAttempt((count) => count + 1),
    start,
    zoom: (factor) => sheet.current?.zoom(factor),
  };
}

async function openedPicture(
  sheet: CompareSheet | null,
  familyDocument: FamilyDocument,
  sheetIndex: number,
): Promise<PictureState | null> {
  try {
    const isShown = await sheet?.show(familyDocument, sheetIndex);
    return isShown === true ? PictureState.READY : null;
  } catch {
    return PictureState.BROKEN;
  }
}

type PictureAnswer = { openingKey: string; picture: PictureState };

type SheetPicture = {
  picture: PictureState;
  retry: () => void;
  start: (canvas: HTMLCanvasElement) => () => void;
  zoom: (factor: number) => void;
};
