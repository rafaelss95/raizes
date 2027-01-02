import type { ShownAlert } from '#source/client/tree-watch/alert-types';
import type { LoadedAlerts } from '#source/client/tree-watch/alerts-client';
import { loadRole } from '#source/client/access/access-client';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { ignoreFailure } from '#source/client/controls/elements';
import { treeWatchTexts } from '#source/client/texts/tree-watch-texts';
import { loadTreeAlerts, saveSettledAlert } from '#source/client/tree-watch/alerts-client';

const work = { isBusy: false };
export const alertsStore = new Store<LoadedAlerts | null>(null);

export async function readAlerts(): Promise<void> {
  alertsStore.change(null);
  const { failure, permissions } = await loadRole();
  if (failure == null && !permissions.canEdit) {
    closeWindow(WindowName.ALERTS);
    return;
  }
  alertsStore.change(await loadTreeAlerts());
}

export async function settleAlert(id: string, isSettled: boolean): Promise<void> {
  if (work.isBusy) {
    return;
  }
  work.isBusy = true;
  const saved = await saveSettledAlert(id, isSettled);
  work.isBusy = false;
  if (saved.alerts == null) {
    pageAction('showToast')(saved.failure);
    return;
  }
  alertsStore.change(saved);
  if (isSettled) {
    pageAction('showNotice')(treeWatchTexts.settled, () => {
      settleAlert(id, false).catch(ignoreFailure);
    });
  } else {
    pageAction('showToast')(treeWatchTexts.reopened);
  }
}

export function splitAlerts(alerts: ReadonlyArray<ShownAlert>): SplitAlerts {
  return {
    open: alerts.filter(({ isSettled }) => !isSettled),
    settled: alerts.filter(({ isSettled }) => isSettled),
  };
}

type SplitAlerts = { open: ReadonlyArray<ShownAlert>; settled: ReadonlyArray<ShownAlert> };
