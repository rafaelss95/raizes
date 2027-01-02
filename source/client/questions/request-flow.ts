import type { RequestPlan } from '#source/client/questions/request-plan';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { dayKey } from '#source/client/controls/day-key';
import { ignoreFailure } from '#source/client/controls/elements';
import { REQUEST_VALUE } from '#source/client/questions/question-place';
import { requestZip } from '#source/client/questions/request-files';
import { requestPlan } from '#source/client/questions/request-plan';
import { loadResearchLog, markRequests } from '#source/client/questions/research-log';
import { requestFileName, requestTexts } from '#source/client/texts/request-texts';
import { RequestState } from '#source/infrastructure/wire-format';

const ZIP_TYPE = 'application/zip';
const startState: RequestScreen = { failure: null, file: null, fileFailure: null, plan: null };
const work = { address: '', round: 0 };
export const requestStore = new Store(startState);

export async function askAgain(questionId: string): Promise<void> {
  const { failure } = await markRequests([questionId], RequestState.REOPENED);
  pageAction('showToast')(failure ?? requestTexts.reopened);
  if (failure == null && isShown()) {
    startRequest();
  }
}

export async function markDownloaded({ next }: RequestPlan): Promise<void> {
  const ids = next.map(({ question }) => question.id);
  const { failure } = await markRequests(ids, RequestState.ASKED);
  pageAction('showToast')(failure ?? requestTexts.marked);
}

export function startRequest(): void {
  work.round += 1;
  requestStore.change(startState);
  load(work.round).catch(ignoreFailure);
}

async function builtFile({ next }: RequestPlan): Promise<RequestFile | null> {
  const today = new Date();
  const name = requestFileName(dayKey(today));
  try {
    const file = new File([await requestZip(next, today)], name, { type: ZIP_TYPE });
    URL.revokeObjectURL(work.address);
    work.address = URL.createObjectURL(file);
    return { address: work.address, name };
  } catch {
    return null;
  }
}

function isShown(): boolean {
  return openWindows().get(WindowName.QUESTIONS) === REQUEST_VALUE;
}

async function load(round: number): Promise<void> {
  const isCurrent = (): boolean => round === work.round && isShown();
  const { failure, log } = await loadResearchLog();
  if (!isCurrent()) {
    return;
  }
  const plan = failure == null ? requestPlan(log) : null;
  requestStore.change({ ...startState, failure, plan });
  if (plan == null || plan.next.length === 0) {
    return;
  }
  const file = await builtFile(plan);
  if (isCurrent()) {
    requestStore.change({
      failure,
      file,
      fileFailure: file == null ? requestTexts.failure : null,
      plan,
    });
  }
}

type RequestFile = { address: string; name: string };

export type RequestScreen = {
  failure: string | null;
  file: RequestFile | null;
  fileFailure: string | null;
  plan: RequestPlan | null;
};
