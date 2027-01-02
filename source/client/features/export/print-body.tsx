import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { Draw } from '#source/client/design-system/drawing';
import type {
  GenerationLimit,
  PaperSheets,
  PaperSize,
  PrintSheet,
} from '#source/client/scenes/print-tree/print-types';
import { useStore } from '#source/client/app/use-store';
import { isTreeFiltered } from '#source/client/controls/tree-matches';
import { DeskShape, PrintDesk } from '#source/client/design-system/print-desk';
import { Tabs } from '#source/client/design-system/tabs';
import {
  choosePrintModel,
  choosePrintPaper,
  printDesk,
  tellPrintFailure,
} from '#source/client/export/print-desk';
import {
  closeView,
  CUT_MILLIMETERS,
  hasRoomInLargerPaper,
  isLegible,
  isWide,
  paperCentimeters,
  printModels,
  printPapers,
  sheetCount,
  suggestedPaper,
} from '#source/client/scenes/print-tree/print-paper';
import { PrintModel } from '#source/client/scenes/print-tree/print-types';
import { drawSheet } from '#source/client/scenes/print-tree/sheet-canvas';
import { pageCopy } from '#source/client/texts/page-texts';
import { modelText, paperDetail, paperName, printTexts } from '#source/client/texts/print-texts';
import { viewCopy } from '#source/client/texts/view-texts';

const PREVIEW_AREA_IN_PIXELS = 6_000_000;
const THUMBNAIL_WIDTH_IN_PIXELS = 260;

export function PrintBody(): ReactNode {
  const { attempt, model, paper, sheets } = useStore(printDesk);
  const [isClose, setIsClose] = useState(false);
  const sheet = sheetOf(sheets.get(model), paper);
  const draw = useMemo(
    () => (sheet == null ? null : drawingOf(sheet, previewWidth(sheet))),
    [sheet],
  );
  return (
    <PrintDesk.Root key={attempt}>
      <PrintDesk.Stage
        closePlace={closeView(model)}
        draw={draw}
        isClose={isClose}
        label={modelText(model).name}
        onZoom={() => setIsClose(!isClose)}
        shape={sheet != null && isWide(sheet) ? DeskShape.WIDE : DeskShape.TALL}
        zoomText={isClose ? printTexts.wholeView : printTexts.closeView}
      />
      <PrintDesk.Choices>
        {printModels.map((choice) => (
          <ModelChoice
            isChosen={choice === model}
            key={choice}
            model={choice}
            onChoose={() => {
              choosePrintModel(choice);
              setIsClose(false);
            }}
            sheet={sheetOf(sheets.get(choice), choice === model ? paper : suggestedPaper(choice))}
          />
        ))}
      </PrintDesk.Choices>
      <PrintDesk.Explanation>{sheet == null ? '' : explanation(model)}</PrintDesk.Explanation>
      <Tabs
        chosen={paper}
        label={pageCopy.printPaper}
        onChoose={choosePrintPaper}
        tabs={sheet == null ? [] : printPapers.map((size) => paperTab(sheet, size))}
      />
      <PrintDesk.Note>
        {sheet == null
          ? printTexts.drawing
          : note(sheet, paper, hasRoomInLargerPaper(sheets.get(model), sheet))}
      </PrintDesk.Note>
    </PrintDesk.Root>
  );
}

function ModelChoice({ isChosen, model, onChoose, sheet }: ModelChoiceProps): ReactNode {
  const draw = useMemo(
    () => (sheet == null ? null : drawingOf(sheet, THUMBNAIL_WIDTH_IN_PIXELS)),
    [sheet],
  );
  return (
    <PrintDesk.Choice
      count={sheet == null ? '' : viewCopy.peopleCount(sheet.personCount)}
      draw={draw}
      isChosen={isChosen}
      name={modelText(model).name}
      onChoose={() => {
        if (sheet != null && !isChosen) {
          onChoose();
        }
      }}
    />
  );
}

function drawingOf(sheet: PrintSheet, width: number): Draw {
  return (canvas) => {
    try {
      drawSheet(canvas, sheet, width);
    } catch {
      tellPrintFailure();
    }
  };
}

function explanation(model: PrintModel): string {
  const { explanation: about } = modelText(model);
  return model === PrintModel.FAMILY && isTreeFiltered()
    ? `${about} ${printTexts.onlyShown}`
    : about;
}

function limitNotes(limit: GenerationLimit, hasRoomInLarger: boolean): ReadonlyArray<string> {
  return [
    printTexts.fewerGenerations(limit, hasRoomInLarger),
    isTreeFiltered() ? printTexts.otherGenerationsFiltered : printTexts.otherGenerations,
  ];
}

function note(sheet: PrintSheet, paper: PaperSize, hasRoomInLarger: boolean): string {
  const { limit } = sheet;
  return [
    limit == null ? [] : limitNotes(limit, hasRoomInLarger),
    sheetCount(sheet) === 1 ? [] : printTexts.severalSheets(sheet.grid),
    isLegible(sheet, paper) ? printTexts.trim(CUT_MILLIMETERS) : printTexts.smallLetters,
  ]
    .flat()
    .join(' ');
}

function paperTab(sheet: PrintSheet, paper: PaperSize): PaperTab {
  const { across, down } = paperCentimeters(sheet, paper);
  return { detail: paperDetail(across, down), label: paperName(paper), value: paper };
}

function previewWidth({ height, width }: PrintSheet): number {
  return Math.sqrt((PREVIEW_AREA_IN_PIXELS * width) / height);
}

function sheetOf(sheets: PaperSheets | undefined, paper: PaperSize): PrintSheet | null {
  return sheets?.get(paper) ?? null;
}

type ModelChoiceProps = {
  isChosen: boolean;
  model: PrintModel;
  onChoose: () => void;
  sheet: PrintSheet | null;
};

type PaperTab = { detail: string; label: string; value: PaperSize };
