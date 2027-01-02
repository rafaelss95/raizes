import '#source/client/styles/request.css';
import type { RequestFile } from '#source/client/questions/request-markup';
import type { RequestPlan } from '#source/client/questions/request-plan';
import type { ResearchLog } from '#source/client/questions/research-log';
import { currentProfile } from '#source/client/access/access-role';
import { pageAction } from '#source/client/app/page-actions';
import { dayKey } from '#source/client/controls/day-key';
import { ignoreFailure } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { questionsMessageHtml } from '#source/client/questions/questions-markup';
import { requestZip } from '#source/client/questions/request-files';
import { requestFootHtml, requestHtml } from '#source/client/questions/request-markup';
import { requestPlan } from '#source/client/questions/request-plan';
import { loadResearchLog, markRequests } from '#source/client/questions/research-log';
import { questionsTexts } from '#source/client/texts/questions-texts';
import { requestFileName, requestTexts } from '#source/client/texts/request-texts';
import { waitingHtml } from '#source/client/windows/loading';
import { isOwnerProfile } from '#source/infrastructure/access-profile';
import { RequestState } from '#source/infrastructure/wire-format';

export const REQUEST_VALUE = 'request';
const ZIP_TYPE = 'application/zip';
const state: RequestScreen = { address: '', round: 0 };

export async function askAgain(questionId: string, isShown: () => boolean): Promise<void> {
  const { failure } = await markRequests([questionId], RequestState.REOPENED);
  pageAction('showToast')(failure ?? requestTexts.reopened);
  if (failure == null && isShown()) {
    await showRequest(isShown);
  }
}

export function canRequest(): boolean {
  return isOwnerProfile(currentProfile());
}

export async function showRequest(isShown: () => boolean): Promise<void> {
  state.round += 1;
  const { round } = state;
  const isCurrent = (): boolean => round === state.round && isShown();
  bodyElement().innerHTML = waitingHtml(questionsTexts.loading);
  footElement().replaceChildren();
  const { failure, log } = await loadResearchLog();
  if (!isCurrent()) {
    return;
  } else if (failure != null) {
    bodyElement().innerHTML = questionsMessageHtml(failure);
    return;
  }
  await showPlan(log, isCurrent);
}

function bodyElement(): HTMLElement {
  return elementOf('questions-body', HTMLElement);
}

async function builtFile({ next }: RequestPlan): Promise<RequestFile | null> {
  const today = new Date();
  const name = requestFileName(dayKey(today));
  try {
    const file = new File([await requestZip(next, today)], name, { type: ZIP_TYPE });
    URL.revokeObjectURL(state.address);
    state.address = URL.createObjectURL(file);
    return { address: state.address, name };
  } catch {
    return null;
  }
}

function footElement(): HTMLElement {
  return elementOf('questions-foot', HTMLElement);
}

async function markDownloaded({ next }: RequestPlan): Promise<void> {
  const ids = next.map(({ question }) => question.id);
  const { failure } = await markRequests(ids, RequestState.ASKED);
  pageAction('showToast')(failure ?? requestTexts.marked);
}

async function showPlan(log: ResearchLog, isCurrent: () => boolean): Promise<void> {
  const plan = requestPlan(log);
  bodyElement().innerHTML = requestHtml(plan);
  if (plan.next.length === 0) {
    return;
  }
  footElement().innerHTML = requestFootHtml(null);
  const file = await builtFile(plan);
  if (!isCurrent()) {
    return;
  } else if (file == null) {
    footElement().innerHTML = questionsMessageHtml(requestTexts.failure);
    return;
  }
  footElement().innerHTML = requestFootHtml(file);
  elementOf('request-save', HTMLElement).addEventListener('click', () => {
    markDownloaded(plan).catch(ignoreFailure);
  });
}

type RequestScreen = { address: string; round: number };
