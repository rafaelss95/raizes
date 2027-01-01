export enum ReportKind {
  DESCENDANTS = 'descendants',
  FAMILY_SHEET = 'family-sheet',
}

export function reportKindOrNull(value: string): ReportKind | null {
  return Object.values(ReportKind).find((kind: string) => kind === value) ?? null;
}
