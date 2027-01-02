import type { ListedFailure } from '#source/client/site-failures/failures-client';
import { loadRole } from '#source/client/access/access-client';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { loadFailures, removeFailure } from '#source/client/site-failures/failures-client';
import { agentFailureText, failuresTexts } from '#source/client/texts/failures-texts';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

const startState: FailuresState = { failure: null, failures: null, removingIds: new Set() };
export const failuresStore = new Store<FailuresState>(startState);

export async function copyDetails(failure: ListedFailure): Promise<void> {
  try {
    await navigator.clipboard.writeText(agentFailureText(failure));
    pageAction('showToast')(failuresTexts.copied);
  } catch {
    pageAction('showToast')(failuresTexts.copyFailed);
  }
}

export function lastMomentOf({ lastAt }: ListedFailure): string {
  return shortMomentText(lastAt, new Date()) ?? '';
}

export async function readFailures(): Promise<void> {
  failuresStore.change(startState);
  const [role, { failure, failures }] = await Promise.all([loadRole(), loadFailures()]);
  if (failure == null) {
    change({ failures });
  } else if (role.failure == null && isOwnerProfile(role.profile)) {
    change({ failure });
  } else {
    closeWindow(WindowName.FAILURES);
  }
}

export async function takeOut(id: string): Promise<void> {
  change({ removingIds: new Set(failuresStore.current().removingIds).add(id) });
  const failure = await removeFailure(id);
  const { failures, removingIds } = failuresStore.current();
  const others = new Set(removingIds);
  others.delete(id);
  change({
    removingIds: others,
    ...(failure == null && { failures: failures?.filter((listed) => listed.id !== id) ?? null }),
  });
  pageAction('showToast')(failure ?? failuresTexts.removed);
}

function change(changes: Partial<FailuresState>): void {
  failuresStore.change({ ...failuresStore.current(), ...changes });
}

type FailuresState = {
  failure: string | null;
  failures: ReadonlyArray<ListedFailure> | null;
  removingIds: ReadonlySet<string>;
};
