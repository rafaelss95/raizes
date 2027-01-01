import type { Generation } from '#source/client/family/descendants';
import type { ReportKind } from '#source/client/scenes/family-reports/report-kind';

export type DescendantsReport = {
  generations: ReadonlyArray<Generation>;
  hasProbable: boolean;
  ids: ReadonlyArray<string>;
  summary: string;
  title: string;
};

export type Report = {
  bodyHtml: string;
  chosen: string;
  chosenUnion: string;
  helpTexts: ReadonlyArray<string>;
  kind: ReportKind;
  options: ReadonlyArray<ReportOption>;
  title: string;
  unions: ReadonlyArray<ReportOption>;
  value: string;
  write: () => Promise<Uint8Array>;
};

export type ReportOption = { label: string; value: string };
