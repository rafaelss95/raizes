import type { Generation } from '#source/client/family/descendants';
import type { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import type { SheetContents } from '#source/client/scenes/family-reports/sheet-contents';

type DescendantsContent = { kind: ReportKind.DESCENDANTS; report: DescendantsReport };

export type DescendantsReport = {
  generations: ReadonlyArray<Generation>;
  hasProbable: boolean;
  ids: ReadonlyArray<string>;
  summary: string;
  title: string;
};

type FamilySheetContent = { contents: SheetContents; kind: ReportKind.FAMILY_SHEET };

export type Report = {
  chosen: string;
  chosenUnion: string;
  content: ReportContent;
  helpTexts: ReadonlyArray<string>;
  options: ReadonlyArray<ReportOption>;
  title: string;
  unions: ReadonlyArray<ReportOption>;
  value: string;
  write: () => Promise<Uint8Array>;
};

export type ReportContent = DescendantsContent | FamilySheetContent;

export type ReportOption = { label: string; value: string };
