import type { ReactNode } from 'react';
import { useCallback } from 'react';
import type { ReadingSession } from '#source/client/scenes/documents/reading-session';
import type { ReadingView } from '#source/client/scenes/documents/reading-view';
import { useStore } from '#source/client/app/use-store';
import { LockedScene, ReaderTable } from '#source/client/design-system/reader-table';
import { ReaderText } from '#source/client/design-system/reader-text';
import { ReaderLayer, ReaderLook, ReaderWindow } from '#source/client/design-system/reader-window';
import { SheetTurns, SheetTurnsLook } from '#source/client/design-system/sheet-turns';
import { LockedActions, ReaderActions } from '#source/client/features/documents/reader-actions';
import { ReaderTextSheet } from '#source/client/features/documents/reader-text-sheet';
import { isCovered } from '#source/client/scenes/documents/covered-document';
import { setPlaceOf } from '#source/client/scenes/documents/document-sets';
import { readingRequests } from '#source/client/scenes/documents/reading-requests';
import { sessionOf } from '#source/client/scenes/documents/reading-session';
import { waitText } from '#source/client/scenes/documents/reading-view';
import { commonTexts } from '#source/client/texts/common-texts';
import { documentTexts, sheetPlaceText } from '#source/client/texts/documents-texts';

const FEWEST_SHEETS_TO_TURN = 2;

export function DocumentScreen(): ReactNode {
  const request = useStore(readingRequests);
  const session = request == null ? null : sessionOf(request);
  if (request == null || session == null) {
    return null;
  }
  return (
    <ReaderWindow isCovered={isCovered} openingKey={request.number}>
      <OpenDocument key={request.number} session={session} />
    </ReaderWindow>
  );
}

function OpenDocument({ session }: OpenDocumentProps): ReactNode {
  const start = useCallback((canvas: HTMLCanvasElement) => session.start(canvas), [session]);
  const leave = useCallback(() => session.close(), [session]);
  const view = useStore(session.view);
  const Actions = session.isLocked ? LockedActions : ReaderActions;
  return (
    <ReaderLayer
      closeLabel={commonTexts.close}
      look={lookOf(session, view)}
      onLeave={leave}
      picture={view.picture}
    >
      <ReaderTable
        label={documentTexts.documentPage}
        onPoint={(point) => session.point(point)}
        onReady={start}
        status={waitText(view.picture, session.isLocked)}
      >
        {session.isLocked ? <LockedScene /> : <Sheets session={session} view={view} />}
      </ReaderTable>
      <ReaderText.Sheet>
        <ReaderTextSheet session={session} view={view} />
        <Actions session={session} view={view} />
      </ReaderText.Sheet>
    </ReaderLayer>
  );
}

function Sheets({ session, view: { progress } }: SheetsProps): ReactNode {
  const { familyDocument } = session;
  const { countAfter, countBefore, nextId, previousId } = setPlaceOf(familyDocument);
  const ownCount = familyDocument.sheets.length;
  const total = countBefore + ownCount + countAfter;
  if (progress == null || total < FEWEST_SHEETS_TO_TURN) {
    return null;
  }
  const { sheetIndex } = progress;
  return (
    <SheetTurns
      look={SheetTurnsLook.READER}
      next={{
        isDisabled: nextId == null && sheetIndex === ownCount - 1,
        label: documentTexts.nextSheet,
        onPress: (): void => session.turn(1),
      }}
      place={sheetPlaceText(countBefore + sheetIndex + 1, total)}
      previous={{
        isDisabled: previousId == null && sheetIndex === 0,
        label: documentTexts.previousSheet,
        onPress: (): void => session.turn(-1),
      }}
    />
  );
}

function lookOf({ isLocked }: ReadingSession, { isFinished }: ReadingView): ReaderLook {
  if (isLocked) {
    return ReaderLook.LOCKED;
  }
  return isFinished ? ReaderLook.FINISHED : ReaderLook.READING;
}

type OpenDocumentProps = { session: ReadingSession };

type SheetsProps = { session: ReadingSession; view: ReadingView };
