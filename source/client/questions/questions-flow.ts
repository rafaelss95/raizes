import type { Journal } from '#source/client/journal/journal-client';
import type { Find } from '#source/client/questions/finds-client';
import type { QuestionKinds } from '#source/client/questions/kind-filter';
import { loadRole } from '#source/client/access/access-client';
import { openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { ignoreFailure } from '#source/client/controls/elements';
import { isGuest } from '#source/client/family/family-store';
import { loadJournal } from '#source/client/journal/journal-client';
import { loadFinds, sendFind } from '#source/client/questions/finds-client';
import { kindsFrom } from '#source/client/questions/kind-filter';
import {
  listAddressOf,
  PlaceKind,
  placeOf,
  REQUEST_VALUE,
} from '#source/client/questions/question-place';
import { questionsAddress, QuestionTab } from '#source/client/questions/question-tab';
import { takeReturnedHypothesis } from '#source/client/questions/returned-hypothesis';
import { ReviewRole } from '#source/client/questions/review-role';
import { questionsTexts } from '#source/client/texts/questions-texts';

const startState: QuestionsState = {
  failure: null,
  finds: [],
  isFromRequest: false,
  journal: null,
  kinds: null,
  listAddress: '',
  openedAt: new Date(0),
  returnedHypothesisId: null,
  role: ReviewRole.UNKNOWN,
};
const work = { isBusy: false };
export const questionsStore = new Store(startState);

export function beginQuestions(): void {
  const value = openValue() ?? '';
  change({
    isFromRequest: false,
    kinds: kindsFrom(value),
    listAddress: listAddressOf(value),
    openedAt: new Date(),
    returnedHypothesisId: takeReturnedHypothesis(),
  });
  refresh().catch(ignoreFailure);
}

export function chooseKinds(kinds: QuestionKinds): void {
  change({ kinds });
  showValue(questionsAddress(QuestionTab.OPEN, kinds));
}

export function chooseTab(tab: QuestionTab): void {
  showValue(questionsAddress(tab, questionsStore.current().kinds));
}

export function forgetQuestions(): void {
  questionsStore.change(startState);
  if (!isGuest()) {
    loadReviewer().catch(ignoreFailure);
  }
}

export function goBack(): void {
  const { isFromRequest, journal, listAddress } = questionsStore.current();
  const from = openValue() ?? '';
  const { kind } = placeOf(from, journal);
  change({ isFromRequest: false });
  showValue(isFromRequest ? REQUEST_VALUE : listAddressFrom(kind, from, listAddress));
}

export function openFrom(value: string): void {
  const from = openValue() ?? '';
  const { journal, listAddress } = questionsStore.current();
  const { kind } = placeOf(from, journal);
  change({
    isFromRequest: kind === PlaceKind.REQUEST,
    listAddress: listAddressFrom(kind, from, listAddress),
    returnedHypothesisId: null,
  });
  showValue(value);
}

export function openQuestions(value = ''): void {
  const isOpen = openValue() != null;
  showValue(value);
  if (isOpen) {
    beginQuestions();
  }
}

export async function retryQuestions(): Promise<void> {
  await Promise.all([refreshFinds(), refreshJournal()]);
}

export async function sendFound(
  questionId: string,
  files: ReadonlyArray<File>,
  message: string,
): Promise<SentFind> {
  if (work.isBusy) {
    return { failure: null, isSent: false };
  }
  work.isBusy = true;
  const failure = await sendFind(questionId, files, message);
  work.isBusy = false;
  if (failure == null) {
    pageAction('showToast')(questionsTexts.sent);
    refreshFinds().catch(ignoreFailure);
  }
  return { failure, isSent: failure == null };
}

function change(changes: Partial<QuestionsState>): void {
  questionsStore.change({ ...questionsStore.current(), ...changes });
}

function listAddressFrom(kind: PlaceKind, from: string, current: string): string {
  switch (kind) {
    case PlaceKind.INQUIRY:
      return QuestionTab.INQUIRIES;
    case PlaceKind.LIST:
      return from;
    case PlaceKind.QUESTION:
    case PlaceKind.REQUEST:
      return current;
  }
}

async function loadReviewer(): Promise<void> {
  const { failure, permissions } = await loadRole();
  if (failure != null) {
    return;
  }
  change({ role: permissions.canReview ? ReviewRole.REVIEWER : ReviewRole.READER });
  if (permissions.canReview) {
    await refreshFinds();
  }
}

function openValue(): string | null {
  return openWindows().get(WindowName.QUESTIONS) ?? null;
}

async function refresh(): Promise<void> {
  if (!isGuest()) {
    await Promise.all([refreshJournal(), refreshReview()]);
  }
  const value = openValue();
  if (value == null || placeOf(value, questionsStore.current().journal).kind !== PlaceKind.LIST) {
    return;
  }
  const address = listAddressOf(value);
  if (address !== value) {
    showValue(address);
  }
}

async function refreshFinds(): Promise<void> {
  const { failure, finds } = await loadFinds();
  change(failure == null ? { failure, finds } : { failure });
}

async function refreshJournal(): Promise<void> {
  const { journal } = questionsStore.current();
  if (journal == null || journal.failure != null) {
    change({ journal: await loadJournal() });
  }
}

async function refreshReview(): Promise<void> {
  switch (questionsStore.current().role) {
    case ReviewRole.READER:
      break;
    case ReviewRole.REVIEWER:
      await refreshFinds();
      break;
    case ReviewRole.UNKNOWN:
      await loadReviewer();
  }
}

function showValue(value: string): void {
  showWindow(WindowName.QUESTIONS, value);
}

export type QuestionsState = {
  failure: string | null;
  finds: ReadonlyArray<Find>;
  isFromRequest: boolean;
  journal: Journal | null;
  kinds: QuestionKinds;
  listAddress: string;
  openedAt: Date;
  returnedHypothesisId: string | null;
  role: ReviewRole;
};

type SentFind = { failure: string | null; isSent: boolean };
