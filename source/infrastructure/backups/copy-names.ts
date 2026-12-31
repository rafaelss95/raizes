const DAY_LENGTH = 10;
const MONTH_LENGTH = 7;
const MOMENT_PATTERN = /[:.]/gu;
const NAME_PATTERN = /^\d{4}-\d{2}-\d{2}(?:T\d{2}-\d{2}-\d{2}-\d{3}Z(?<restore>-restore)?)?$/u;
const RESTORE_SUFFIX = '-restore';
export const KEPT_MONTH_COUNT = 6;

export enum CopyKind {
  BEFORE_RESTORE = 'before-restore',
  DAILY = 'daily',
  MANUAL = 'manual',
}

export function copyKindOf(name: string): CopyKind | null {
  const match = NAME_PATTERN.exec(name);
  if (match == null) {
    return null;
  } else if (name.length === DAY_LENGTH) {
    return CopyKind.DAILY;
  }
  return match.groups?.restore == null ? CopyKind.MANUAL : CopyKind.BEFORE_RESTORE;
}

export function dayOf(moment: Date): string {
  return moment.toISOString().slice(0, DAY_LENGTH);
}

export function manualName(moment: Date): string {
  return moment.toISOString().replaceAll(MOMENT_PATTERN, '-');
}

export function monthOf(name: string): string {
  return name.slice(0, MONTH_LENGTH);
}

export function restoreName(moment: Date): string {
  return `${manualName(moment)}${RESTORE_SUFFIX}`;
}
