import type { Report } from '#source/client/scenes/family-reports/report-types';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { openedDescendants } from '#source/client/scenes/family-reports/descendants-report';
import { openedFamilySheet } from '#source/client/scenes/family-reports/family-sheet-report';
import { ReportKind, reportKindOrNull } from '#source/client/scenes/family-reports/report-kind';

export function canOpenReport(address: string): boolean {
  return reportAt(address) != null;
}

export function openedReport(address: string): Report {
  return reportAt(address) ?? openedDescendants('');
}

export function reportAddress({ content, value }: Report): string {
  return [content.kind, value].join(VALUE_SEPARATOR);
}

function reportAt(address: string): Report | null {
  const [name = '', ...ids] = address.split(VALUE_SEPARATOR);
  const value = ids.join(VALUE_SEPARATOR);
  switch (reportKindOrNull(name) ?? ReportKind.DESCENDANTS) {
    case ReportKind.DESCENDANTS:
      return openedDescendants(value);
    case ReportKind.FAMILY_SHEET:
      return openedFamilySheet(value);
  }
}
