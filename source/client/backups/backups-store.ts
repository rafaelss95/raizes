import type { StoredCopy } from '#source/infrastructure/backups/stored-copies';
import { loadRole } from '#source/client/access/access-client';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { loadCopies, makeCopy, restoreCopy } from '#source/client/backups/backups-client';
import { backupsTexts, restoredText } from '#source/client/texts/backups-texts';
import { fullMomentText } from '#source/client/texts/moment-texts';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

export enum BackupsWork {
  COPY = 'copy',
  RESTORE = 'restore',
}

const startState: BackupsState = {
  askedName: null,
  copies: null,
  failure: null,
  restored: null,
  work: null,
};
export const backupsStore = new Store<BackupsState>(startState);

export function askToRestore(askedName: string | null): void {
  change({ askedName });
}

export async function copyNow(): Promise<void> {
  change({ work: BackupsWork.COPY });
  const { copies, failure } = await makeCopy();
  change({ work: null, ...(failure == null && { copies }) });
  pageAction('showToast')(failure ?? backupsTexts.copied);
}

export function momentOf({ createdAt }: StoredCopy): string {
  return fullMomentText(createdAt) ?? '';
}

export async function readCopies(): Promise<void> {
  if (backupsStore.current().work != null) {
    return;
  }
  backupsStore.change(startState);
  const { failure: roleFailure, profile } = await loadRole();
  if (roleFailure == null && !isOwnerProfile(profile)) {
    closeWindow(WindowName.BACKUPS);
    return;
  }
  const { copies, failure } = await loadCopies();
  change(failure == null ? { copies } : { failure });
}

export async function restoreAsked(): Promise<void> {
  const { askedName, copies } = backupsStore.current();
  const copy = copies?.find(({ name }) => name === askedName);
  if (copy == null) {
    return;
  }
  change({ work: BackupsWork.RESTORE });
  const { failure, remainingCount } = await restoreCopy(copy.name);
  if (failure == null) {
    change({ restored: restoredText(momentOf(copy), remainingCount), work: null });
    return;
  }
  change({ work: null });
  pageAction('showToast')(failure);
}

function change(changes: Partial<BackupsState>): void {
  backupsStore.change({ ...backupsStore.current(), ...changes });
}

type BackupsState = {
  askedName: string | null;
  copies: ReadonlyArray<StoredCopy> | null;
  failure: string | null;
  restored: string | null;
  work: BackupsWork | null;
};
