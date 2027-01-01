import '#source/client/scenes/family-reports/family-reports.css';
import type { Report, ReportOption } from '#source/client/scenes/family-reports/report-types';
import { neededFile } from '#source/client/app/lazy-parts';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { ignoreFailure } from '#source/client/controls/elements';
import { enhanceSelect } from '#source/client/controls/select-menu';
import { closeSheet, listenToSheet, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { openedDescendants } from '#source/client/scenes/family-reports/descendants-report';
import { openedFamilySheet } from '#source/client/scenes/family-reports/family-sheet-report';
import { ReportKind, reportKindOrNull } from '#source/client/scenes/family-reports/report-kind';
import {
  descendantsTexts,
  familySheetTexts,
  reportFileName,
  reportTexts,
} from '#source/client/texts/family-reports-texts';

const PDF_TYPE = 'application/pdf';
const sheet = { element: 'report-modal', name: WindowName.REPORT };
const kindTexts = {
  [ReportKind.DESCENDANTS]: { label: descendantsTexts.person, title: descendantsTexts.title },
  [ReportKind.FAMILY_SHEET]: { label: familySheetTexts.couple, title: familySheetTexts.title },
} satisfies Record<ReportKind, KindTexts>;
const state: ReportState = {
  address: '',
  previousAddresses: [],
  report: null,
  token: Symbol('report'),
};

enum FileStage {
  FAILED = 'failed',
  READY = 'ready',
  WORKING = 'working',
}

const stageTexts = {
  [FileStage.FAILED]: reportTexts.failure,
  [FileStage.READY]: reportTexts.save,
  [FileStage.WORKING]: reportTexts.preparing,
} satisfies Record<FileStage, string>;

export function startReports(): void {
  registerPageActions({ openReport: openFirstReport });
  startSheet(sheet, openFirstReport);
  listenToSheet(sheet, pressButton, () => Promise.resolve());
  elementOf(sheet.element, HTMLElement).addEventListener('close', forgetFile);
  elementOf('report-tools', HTMLElement).addEventListener('change', () => {
    const union = elementOf('report-union', HTMLSelectElement);
    const chosen = elementOf('report-subject', HTMLSelectElement).value;
    const isSamePerson = chosen === state.report?.chosen;
    follow([chosen, isSamePerson && union.value.length > 0 ? union.value : []].flat());
  });
}

function addressOf({ kind, value }: Report): string {
  return [kind, value].join(VALUE_SEPARATOR);
}

function draw(report: Report): void {
  const { bodyHtml, chosen, chosenUnion, helpTexts, kind, options, unions } = report;
  state.report = report;
  elementOf('report-title', HTMLElement).textContent = kindTexts[kind].title;
  elementOf('report-help', HTMLElement).hidden = helpTexts.length === 0;
  elementOf('tooltip-report', HTMLElement).innerHTML = helpTexts
    .map((text) => `<p>${escapedHtml(text)}</p>`)
    .join('');
  elementOf('report-back', HTMLElement).hidden = state.previousAddresses.length === 0;
  elementOf('report-tools', HTMLElement).innerHTML = [
    fieldHtml('report-subject', kindTexts[kind].label, { chosen, options }),
    fieldHtml('report-union', descendantsTexts.union, { chosen: chosenUnion, options: unions }),
  ].join('');
  enhanceSelect(elementOf('report-subject', HTMLSelectElement), true);
  enhanceSelect(elementOf('report-union', HTMLSelectElement), false);
  const body = elementOf('report-body', HTMLElement);
  body.innerHTML = bodyHtml;
  body.dataset.kind = kind;
  showSheet(sheet, addressOf(report));
  writeFile(report).catch(ignoreFailure);
}

function fieldHtml(name: string, label: string, { chosen, options }: Choices): string {
  const isEmpty = options.length === 0;
  const entries = options.map((option) => {
    const mark = option.value === chosen ? ' selected' : '';
    return `<option${mark} value="${option.value}">${escapedHtml(option.label)}</option>`;
  });
  return `<div class="report-field"${isEmpty ? ' hidden' : ''}><span class="report-label" id="${name}-label">${label}</span><div class="report-select"><select class="ui-select" aria-labelledby="${name}-label" data-element="${name}" id="${name}">${entries.join('')}</select></div></div>`;
}

function follow(ids: ReadonlyArray<string>): void {
  if (state.report != null) {
    openReport([state.report.kind, ...ids].join(VALUE_SEPARATOR));
  }
}

function forgetFile(): void {
  state.token = Symbol('report');
  URL.revokeObjectURL(state.address);
  state.address = '';
}

function openFirstReport(value?: string): void {
  state.previousAddresses = [];
  openReport(value);
}

function openReport(value = ''): void {
  const [name = '', ...ids] = value.split(VALUE_SEPARATOR);
  const report = reportOf(
    reportKindOrNull(name) ?? ReportKind.DESCENDANTS,
    ids.join(VALUE_SEPARATOR),
  );
  if (report != null) {
    draw(report);
  }
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { document: documentId, element, person, sheet: couple } = dataset;
  if (person != null) {
    closeSheet(sheet);
    pageAction('openPerson')(person);
    pageAction('selectPerson')(person);
  } else if (documentId != null) {
    pageAction('openDocument')(documentId);
  } else if (couple != null && state.report != null) {
    state.previousAddresses.push(addressOf(state.report));
    openReport([ReportKind.FAMILY_SHEET, couple].join(VALUE_SEPARATOR));
  } else if (element === 'report-back') {
    openReport(state.previousAddresses.pop());
  } else if (element === 'report-retry' && state.report != null) {
    writeFile(state.report).catch(ignoreFailure);
  }
}

function reportOf(kind: ReportKind, value: string): Report | null {
  switch (kind) {
    case ReportKind.DESCENDANTS:
      return openedDescendants(value);
    case ReportKind.FAMILY_SHEET:
      return openedFamilySheet(value);
  }
}

function showStage(stage: FileStage): void {
  const retry = elementOf('report-retry', HTMLButtonElement);
  elementOf('report-save', HTMLElement).hidden = stage !== FileStage.READY;
  retry.hidden = stage === FileStage.READY;
  retry.disabled = stage === FileStage.WORKING;
  retry.textContent = stageTexts[stage];
}

async function writeFile({ title, write }: Report): Promise<void> {
  forgetFile();
  const { token } = state;
  showStage(FileStage.WORKING);
  try {
    const bytes = await neededFile(write);
    if (state.token !== token) {
      return;
    }
    const file = new File([new Uint8Array(bytes)], reportFileName(title), { type: PDF_TYPE });
    state.address = URL.createObjectURL(file);
    const save = elementOf('report-save', HTMLAnchorElement);
    save.href = state.address;
    save.download = file.name;
    showStage(FileStage.READY);
  } catch {
    if (state.token === token) {
      showStage(FileStage.FAILED);
    }
  }
}

type Choices = { chosen: string; options: ReadonlyArray<ReportOption> };

type KindTexts = { label: string; title: string };

type ReportState = {
  address: string;
  previousAddresses: string[];
  report: Report | null;
  token: symbol;
};
