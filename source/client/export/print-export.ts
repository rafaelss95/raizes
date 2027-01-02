import type { Family } from '#source/client/family/family-types';
import type { PrintSheet } from '#source/client/scenes/print-tree/print-types';
import { neededFile } from '#source/client/app/lazy-parts';
import { pageAction } from '#source/client/app/page-actions';
import { closestElement, ignoreFailure } from '#source/client/controls/elements';
import { isTreeFiltered, treeFilterKey } from '#source/client/controls/tree-matches';
import { family } from '#source/client/family/family-store';
import { firstName, normalizedText } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import { printFile, stopPrinting } from '#source/client/scenes/print-tree/print-file';
import {
  closeView,
  CUT_MILLIMETERS,
  isLegible,
  isWide,
  paperCentimeters,
  paperWidth,
  printModels,
  printPapers,
  sheetCount,
  shouldShowFamily,
  suggestedPaper,
} from '#source/client/scenes/print-tree/print-paper';
import { PaperSize, PrintModel } from '#source/client/scenes/print-tree/print-types';
import { drawSheet } from '#source/client/scenes/print-tree/sheet-canvas';
import { lazyPartsTexts } from '#source/client/texts/lazy-parts-texts';
import {
  modelText,
  paperDetail,
  paperName,
  printFileName,
  printTexts,
} from '#source/client/texts/print-texts';
import { viewCopy } from '#source/client/texts/view-texts';

const HALF = 0.5;
const PDF_TYPE = 'application/pdf';
const PREVIEW_AREA_IN_PIXELS = 6_000_000;
const QUIET_IN_MILLISECONDS = 350;
const SPACE_PATTERN = /\s+/gu;
const THUMBNAIL_WIDTH_IN_PIXELS = 260;
const state: PrintState = {
  address: '',
  drawingToken: null,
  family: null,
  fileToken: null,
  filterKey: '',
  model: PrintModel.CANOPY,
  paper: PaperSize.A2,
  rootId: '',
  sheets: new Map(),
};

export function forgetPrint(): void {
  state.drawingToken = null;
  forgetFile();
}

export async function showPrintExport(rootId: string): Promise<void> {
  const token = Symbol('print');
  state.drawingToken = token;
  const filterKey = treeFilterKey();
  const isSameTree = state.rootId === rootId && state.filterKey === filterKey;
  if (!isSameTree || state.family !== family()) {
    Object.assign(state, { family: family(), filterKey, rootId, sheets: new Map() });
    choose(PrintModel.CANOPY);
  }
  showWaiting();
  try {
    const { printSheet } = await neededFile(
      () => import('#source/client/scenes/print-tree/print-sheets'),
    );
    for (const model of printModels) {
      await nextFrame();
      if (state.drawingToken !== token) {
        return;
      }
      showDrawn(model, state.sheets.get(model) ?? printSheet(model, rootId));
    }
  } catch {
    if (state.drawingToken === token) {
      tellFailure();
    }
  }
}

export function startPrintExport(): void {
  elementOf('print-models', HTMLElement).addEventListener('click', (event) => {
    const chosen = closestElement(event, '[data-model]')?.dataset.model;
    const model = printModels.find((option) => option === chosen);
    if (model != null && model !== state.model && state.sheets.has(model)) {
      choose(model);
      showZoom(false);
      showChoice();
    }
  });
  elementOf('print-papers', HTMLElement).addEventListener('click', (event) => {
    const chosen = closestElement(event, '[data-paper]')?.dataset.paper;
    const paper = printPapers.find((option) => option === chosen);
    if (paper != null && paper !== state.paper) {
      state.paper = paper;
      showChoice();
    }
  });
  elementOf('print-zoom', HTMLElement).addEventListener('click', () =>
    showZoom(elementOf('print-desk', HTMLElement).dataset.zoom !== 'true'),
  );
}

function choose(model: PrintModel): void {
  state.model = model;
  state.paper = suggestedPaper(model);
}

function forgetFile(): void {
  state.fileToken = null;
  stopPrinting();
  URL.revokeObjectURL(state.address);
  state.address = '';
}

function modelHtml(model: PrintModel): string {
  const isChosen = String(model === state.model);
  return `<button aria-pressed="${isChosen}" class="print-model" data-model="${model}" type="button"><span class="print-thumbnail"><canvas aria-hidden="true" class="print-miniature" data-element="print-thumbnail-${model}" height="0" width="0"></canvas></span><b class="print-model-name">${modelText(model).name}</b><small class="print-count" data-element="print-count-${model}"></small></button>`;
}

function explanation(model: PrintModel): string {
  const { explanation: about } = modelText(model);
  return model === PrintModel.FAMILY && isTreeFiltered()
    ? `${about} ${printTexts.onlyShown}`
    : about;
}

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function paperHtml(paper: PaperSize, sheet: PrintSheet): string {
  const { across, down } = paperCentimeters(sheet, paper);
  return `<button aria-pressed="${String(paper === state.paper)}" class="suggestion-tab print-paper" data-paper="${paper}" type="button"><b class="print-paper-name">${paperName(paper)}</b><small class="print-paper-detail">${paperDetail(across, down)}</small></button>`;
}

async function prepareFile(sheet: PrintSheet): Promise<void> {
  const token = Symbol('file');
  forgetFile();
  state.fileToken = token;
  showWaitingFile();
  await new Promise((resolve) => {
    setTimeout(resolve, QUIET_IN_MILLISECONDS);
  });
  if (state.fileToken !== token) {
    return;
  }
  const { model, paper, rootId } = state;
  const name = firstName(rootId);
  try {
    const bytes = await printFile(sheet, {
      paperWidth: paperWidth(sheet, paper),
      title: printTexts.fileTitle(model, name),
    });
    const fileName = printFileName(
      model,
      paper,
      normalizedText(name).replaceAll(SPACE_PATTERN, '-'),
    );
    state.address = URL.createObjectURL(new File([bytes], fileName, { type: PDF_TYPE }));
    const saveLink = elementOf('print-save', HTMLAnchorElement);
    saveLink.href = state.address;
    saveLink.download = fileName;
    saveLink.textContent = printTexts.save;
    saveLink.removeAttribute('aria-disabled');
  } catch {
    if (state.fileToken === token) {
      tellFailure();
    }
  }
}

function showChoice(): void {
  const { model, sheets } = state;
  const sheet = sheets.get(model);
  if (sheet == null) {
    return;
  }
  for (const button of elementOf('print-models', HTMLElement).children) {
    const isChosen = button instanceof HTMLElement && button.dataset.model === model;
    button.setAttribute('aria-pressed', String(isChosen));
  }
  elementOf('print-explanation', HTMLElement).textContent = explanation(model);
  elementOf('print-papers', HTMLElement).innerHTML = printPapers
    .map((paper) => paperHtml(paper, sheet))
    .join('');
  elementOf('print-note', HTMLElement).textContent = [
    sheetCount(sheet) === 1 ? [] : printTexts.severalSheets(sheet.grid),
    isLegible(sheet, state.paper) ? printTexts.trim(CUT_MILLIMETERS) : printTexts.smallLetters,
  ]
    .flat()
    .join(' ');
  const preview = elementOf('print-preview', HTMLCanvasElement);
  preview.setAttribute('aria-label', modelText(model).name);
  elementOf('print-desk', HTMLElement).dataset.shape = isWide(sheet) ? 'wide' : 'tall';
  drawSheet(preview, sheet, Math.sqrt((PREVIEW_AREA_IN_PIXELS * sheet.width) / sheet.height));
  prepareFile(sheet).catch(ignoreFailure);
}

function showDrawn(model: PrintModel, sheet: PrintSheet): void {
  state.sheets.set(model, sheet);
  showThumbnail(model, sheet);
  if (model === PrintModel.CANOPY && shouldShowFamily(sheet)) {
    choose(PrintModel.FAMILY);
  }
  if (model === state.model) {
    showChoice();
  }
}

function showThumbnail(model: PrintModel, sheet: PrintSheet): void {
  drawSheet(
    elementOf(`print-thumbnail-${model}`, HTMLCanvasElement),
    sheet,
    THUMBNAIL_WIDTH_IN_PIXELS,
  );
  elementOf(`print-count-${model}`, HTMLElement).textContent = viewCopy.peopleCount(
    sheet.personCount,
  );
}

function showWaiting(): void {
  elementOf('print-models', HTMLElement).innerHTML = printModels
    .map((model) => modelHtml(model))
    .join('');
  elementOf('print-note', HTMLElement).textContent = printTexts.drawing;
  Object.assign(elementOf('print-preview', HTMLCanvasElement), { height: 0, width: 0 });
  showWaitingFile();
  showZoom(false);
}

function showWaitingFile(): void {
  const saveLink = elementOf('print-save', HTMLAnchorElement);
  saveLink.removeAttribute('href');
  saveLink.setAttribute('aria-disabled', 'true');
  saveLink.textContent = printTexts.saving;
}

function showZoom(isClose: boolean): void {
  const desk = elementOf('print-desk', HTMLElement);
  desk.dataset.zoom = String(isClose);
  elementOf('print-zoom', HTMLElement).textContent = isClose
    ? printTexts.wholeView
    : printTexts.closeView;
  const { across, down } = closeView(state.model);
  desk.scrollTo(
    desk.scrollWidth * across - desk.clientWidth * HALF,
    isClose ? desk.scrollHeight * down - desk.clientHeight * HALF : 0,
  );
}

function tellFailure(): void {
  pageAction('showNotice')(
    printTexts.failure,
    () => {
      showPrintExport(state.rootId).catch(ignoreFailure);
    },
    lazyPartsTexts.tryAgain,
  );
}

type PrintState = {
  address: string;
  drawingToken: symbol | null;
  family: Family | null;
  fileToken: symbol | null;
  filterKey: string;
  model: PrintModel;
  paper: PaperSize;
  rootId: string;
  sheets: Map<PrintModel, PrintSheet>;
};
