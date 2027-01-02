import type { ExportOptionText } from '#source/client/texts/export-window-texts';
import { ExportScreen, isFamilyScreen } from '#source/client/export/export-screens';
import { isGuest } from '#source/client/family/family-store';
import { iconShape } from '#source/client/icons/icon';
import { lockIconHtml } from '#source/client/scenes/documents/lock-look';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import {
  exportOptionTexts,
  exportReportTexts,
  exportWindowTexts,
} from '#source/client/texts/export-window-texts';

const ARROW = `<svg aria-hidden="true" class="export-arrow" viewBox="0 0 24 24">${iconShape('forward')}</svg>`;
const options = [
  {
    drawing:
      '<rect height="16" rx="2.500" width="16" x="4" y="4"/><path d="M4.500 17l4.500-4.500 3.500 3.500 3-3 4 4"/><circle cx="9" cy="8.800" r="1.400"/>',
    screen: ExportScreen.IMAGE,
  },
  {
    drawing:
      '<path d="M7 8.500V4h10v4.500M7 16.500H4.500v-8h15v8H17"/><path d="M7 13.500h10V20H7z"/>',
    screen: ExportScreen.PRINT,
  },
  {
    drawing:
      '<path d="M13.500 3.500H6v17h12V8zM13.500 3.500V8H18"/><path d="M12 11v6M9.500 14.500L12 17l2.500-2.500"/>',
    screen: ExportScreen.FILE,
  },
] as const;
const reportOptions = [
  {
    drawing:
      '<circle cx="12" cy="5.500" r="2.300"/><circle cx="5.500" cy="18.500" r="2.300"/><circle cx="12" cy="18.500" r="2.300"/><circle cx="18.500" cy="18.500" r="2.300"/><path d="M12 7.800v8.400M5.500 16.200V12h13v4.200"/>',
    kind: ReportKind.DESCENDANTS,
  },
  {
    drawing:
      '<path d="M5.500 3.500h13v17h-13z"/><circle cx="9.800" cy="8" r="1.500"/><circle cx="14.200" cy="8" r="1.500"/><path d="M8.500 12.500h7M8.500 15h7M8.500 17.500h4.500"/>',
    kind: ReportKind.FAMILY_SHEET,
  },
] as const;
const DOSSIER_DRAWING =
  '<path d="M3.500 7.500V19h17V7.500h-8L10.500 5h-7z"/><path d="M8 12h8M8 15.500h5"/>';

export function exportOptionsHtml(): string {
  const screens = options.map(({ drawing, screen }) =>
    optionHtml({
      attribute: `data-screen="${screen}"`,
      drawing,
      isLocked: isGuest() && isFamilyScreen(screen),
      text: exportOptionTexts[screen],
    }),
  );
  const dossier = optionHtml({
    attribute: 'data-dossier',
    drawing: DOSSIER_DRAWING,
    isLocked: isGuest(),
    text: exportWindowTexts.dossier,
  });
  const reports = reportOptions.map(({ drawing, kind }) =>
    optionHtml({
      attribute: `data-report="${kind}"`,
      drawing,
      isLocked: false,
      text: exportReportTexts[kind],
    }),
  );
  return [screens, reports, dossier].flat().join('');
}

function optionHtml({ attribute, drawing, isLocked, text }: ExportOption): string {
  const { explanation, name } = text;
  const end = isLocked ? lockIconHtml('export-lock') : ARROW;
  const note = isLocked ? exportWindowTexts.familyOnly : explanation;
  return `<button class="export-option" ${attribute} type="button"${isLocked ? ' disabled' : ''}><span class="export-icon"><svg aria-hidden="true" class="export-drawing" viewBox="0 0 24 24">${drawing}</svg></span><span class="export-words"><b class="export-name">${name}</b><small class="export-note">${note}</small></span>${end}</button>`;
}

type ExportOption = {
  attribute: string;
  drawing: string;
  isLocked: boolean;
  text: ExportOptionText;
};
