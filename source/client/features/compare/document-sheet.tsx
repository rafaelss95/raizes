import type { ReactNode } from 'react';
import { Fragment, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Reading } from '#source/client/family/disagreements';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { MarkedLine } from '#source/client/scenes/compare/compare-lines';
import { CompareSide } from '#source/client/design-system/compare-side';
import { SheetTurns, SheetTurnsLook } from '#source/client/design-system/sheet-turns';
import { useSheetPicture } from '#source/client/features/compare/use-sheet-picture';
import { linesOf, plainText } from '#source/client/scenes/compare/compare-lines';
import { readSheet, sheetOfLine, waitTextOf } from '#source/client/scenes/compare/shown-sheet';
import { isJoinedToNext } from '#source/client/scenes/documents/line-joins';
import { compareTexts, pictureOfText } from '#source/client/texts/compare-texts';
import { sheetPlaceText } from '#source/client/texts/documents-texts';

const FEWEST_SHEETS_TO_TURN = 2;
const MARK_PLACE = 0.3;
const ZOOM_STEP = 1.6;

export function DocumentSheet(props: DocumentSheetProps): ReactNode {
  const { familyDocument, number, reading } = props;
  const [shown, setShown] = useState(() => ({ ...readSheet(familyDocument, reading), number }));
  if (shown.number !== number) {
    setShown({ ...readSheet(familyDocument, reading), number });
  }
  const showLine = useCallback(
    (line: MarkedLine) => setShown((current) => ({ ...sheetOfLine(line), number: current.number })),
    [],
  );
  const { picture, retry, start, zoom } = useSheetPicture(familyDocument, shown, showLine);
  return (
    <CompareSide.Root picture={picture}>
      {props.children}
      <CompareSide.Table>
        <CompareSide.Picture label={pictureOfText(familyDocument.title)} onReady={start} />
        <CompareSide.Wait onPress={retry}>{waitTextOf(picture)}</CompareSide.Wait>
        <CompareSide.Zoom
          closer={{ label: compareTexts.closer, onPress: (): void => zoom(1 / ZOOM_STEP) }}
          farther={{ label: compareTexts.farther, onPress: (): void => zoom(ZOOM_STEP) }}
        />
        <Turns
          count={familyDocument.sheets.length}
          onTurn={(sheetIndex) => setShown({ ...shown, sheetIndex })}
          sheetIndex={shown.sheetIndex}
        />
      </CompareSide.Table>
      <SheetText familyDocument={familyDocument} marked={shown.marked} onLine={showLine} />
    </CompareSide.Root>
  );
}

function SheetText({ familyDocument, marked, onLine }: SheetTextProps): ReactNode {
  const text = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => linesOf(familyDocument), [familyDocument]);
  const places = new Set(marked.map(({ line }) => line));
  useLayoutEffect(() => {
    const first =
      marked.length === 0 ? null : text.current?.querySelector<HTMLElement>('[data-marked="true"]');
    text.current?.scrollTo({
      behavior: 'instant',
      top: first == null ? 0 : first.offsetTop - text.current.clientHeight * MARK_PLACE,
    });
  }, [marked]);
  return (
    <CompareSide.Text hasMark={lines.some(({ line }) => places.has(line))} text={text}>
      {lines.length === 0 ? (
        <CompareSide.Hint>{compareTexts.withoutTranscription}</CompareSide.Hint>
      ) : null}
      {lines.map((each, index) => (
        <Fragment key={`${String(each.passageIndex)} ${String(each.lineIndex)}`}>
          <CompareSide.Line isMarked={places.has(each.line)} onPress={() => onLine(each)}>
            {plainText(each.line, lines[index + 1]?.line)}
          </CompareSide.Line>
          {isJoinedToNext(each.line) ? null : ' '}
        </Fragment>
      ))}
    </CompareSide.Text>
  );
}

function Turns({ count, onTurn, sheetIndex }: TurnsProps): ReactNode {
  return count < FEWEST_SHEETS_TO_TURN ? null : (
    <SheetTurns
      look={SheetTurnsLook.COMPARE}
      next={{
        isDisabled: sheetIndex + 1 >= count,
        label: compareTexts.nextSheet,
        onPress: (): void => onTurn(sheetIndex + 1),
      }}
      place={sheetPlaceText(sheetIndex + 1, count)}
      previous={{
        isDisabled: sheetIndex === 0,
        label: compareTexts.previousSheet,
        onPress: (): void => onTurn(sheetIndex - 1),
      }}
    />
  );
}

type DocumentSheetProps = {
  children: ReactNode;
  familyDocument: FamilyDocument;
  number: number;
  reading: Reading | null;
};

type SheetTextProps = {
  familyDocument: FamilyDocument;
  marked: ReadonlyArray<MarkedLine>;
  onLine: (line: MarkedLine) => void;
};

type TurnsProps = { count: number; onTurn: (sheetIndex: number) => void; sheetIndex: number };
