import type { Family } from '#source/client/family/family-types';
import type { PaperSheets, PaperSize } from '#source/client/scenes/print-tree/print-types';
import { neededFile } from '#source/client/app/lazy-parts';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { viewState } from '#source/client/app/view-state';
import { treeFilterKey } from '#source/client/controls/tree-matches';
import { family } from '#source/client/family/family-store';
import {
  printModels,
  shouldShowFamily,
  suggestedPaper,
} from '#source/client/scenes/print-tree/print-paper';
import { PrintModel } from '#source/client/scenes/print-tree/print-types';
import { lazyPartsTexts } from '#source/client/texts/lazy-parts-texts';
import { printTexts } from '#source/client/texts/print-texts';

export const printDesk = new Store<PrintDesk>({
  attempt: 0,
  model: PrintModel.CANOPY,
  paper: suggestedPaper(PrintModel.CANOPY),
  sheets: new Map(),
  tree: null,
});

export function choosePrintModel(model: PrintModel): void {
  changeDesk({ model, paper: suggestedPaper(model) });
}

export function choosePrintPaper(paper: PaperSize): void {
  changeDesk({ paper });
}

export async function drawPrints(signal: AbortSignal): Promise<void> {
  try {
    const { printSheets } = await neededFile(
      () => import('#source/client/scenes/print-tree/print-sheets'),
    );
    for (const model of printModels) {
      await nextFrame();
      if (signal.aborted) {
        return;
      }
      const drawn = printDesk.current().sheets.get(model);
      placeSheets(model, drawn ?? printSheets(model, viewState.rootId));
    }
  } catch {
    if (!signal.aborted) {
      tellPrintFailure();
    }
  }
}

export function preparePrints(): void {
  const { tree } = printDesk.current();
  const filterKey = treeFilterKey();
  const isSameTree =
    tree?.family === family() && tree.filterKey === filterKey && tree.rootId === viewState.rootId;
  if (!isSameTree) {
    changeDesk({
      sheets: new Map(),
      tree: { family: family(), filterKey, rootId: viewState.rootId },
    });
    choosePrintModel(PrintModel.CANOPY);
  }
}

export function tellPrintFailure(): void {
  pageAction('showNotice')(
    printTexts.failure,
    () => changeDesk({ attempt: printDesk.current().attempt + 1 }),
    lazyPartsTexts.tryAgain,
  );
}

function changeDesk(change: Partial<PrintDesk>): void {
  printDesk.change({ ...printDesk.current(), ...change });
}

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function placeSheets(model: PrintModel, drawn: PaperSheets): void {
  changeDesk({ sheets: new Map(printDesk.current().sheets).set(model, drawn) });
  const sheet = drawn.get(suggestedPaper(model));
  if (model === PrintModel.CANOPY && sheet != null && shouldShowFamily(sheet)) {
    choosePrintModel(PrintModel.FAMILY);
  }
}

type PrintDesk = {
  attempt: number;
  model: PrintModel;
  paper: PaperSize;
  sheets: ReadonlyMap<PrintModel, PaperSheets>;
  tree: PrintedTree | null;
};

type PrintedTree = { family: Family; filterKey: string; rootId: string };
