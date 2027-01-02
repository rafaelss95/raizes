import type { Recollection } from '#source/client/recollections/recollections';
import type { Replies } from '#source/client/recollections/replies-client';
import { currentPermissions } from '#source/client/access/access-role';
import { openWindows } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { isViewerLinked } from '#source/client/app/start-person';
import { Store } from '#source/client/app/store';
import { currentViewerId } from '#source/client/app/viewer';
import { ignoreFailure } from '#source/client/controls/elements';
import { family, findPerson, isGuest } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import {
  canAskAnother,
  canOffer,
  nextRecollection,
} from '#source/client/recollections/recollection-pace';
import { loadReplies, sendReply } from '#source/client/recollections/replies-client';
import { sendAnswers } from '#source/client/recollections/send-answers';
import { recollectionTexts } from '#source/client/texts/recollection-texts';
import { RecollectionReply } from '#source/infrastructure/wire-format';

const work = { isBusy: false };
export const recollectionStore = new Store<RecollectionState>({
  isOffered: false,
  question: null,
  replies: { closedIds: [], given: [] },
});

export function answererId(): string | null {
  const { canSend } = currentPermissions();
  return canSend && isViewerLinked() && !isGuest() ? currentViewerId() : null;
}

export function hideCard(): void {
  change({ isOffered: false });
}

export async function loadQuestion(): Promise<LoadedQuestion> {
  const { failure, replies } = await loadReplies();
  if (failure == null) {
    change({ question: nextQuestion(replies), replies });
  }
  return { failure };
}

export async function offerCard(): Promise<void> {
  if (answererId() == null) {
    return;
  }
  const { failure } = await loadQuestion();
  const { question, replies } = recollectionStore.current();
  if (failure == null && question != null && openWindows().size === 0) {
    change({ isOffered: canOffer(replies, new Date()) });
  }
}

export function postpone(): void {
  hideCard();
  pageAction('showToast')(recollectionTexts.laterDone);
  const { question } = recollectionStore.current();
  if (question != null) {
    remember(RecollectionReply.LATER, null);
    sendReply(question.id, RecollectionReply.LATER).catch(ignoreFailure);
  }
}

export function sendAnswer(answers: ReadonlyArray<string>): Promise<SentReply | null> {
  const { question } = recollectionStore.current();
  const viewerId = answererId();
  return question == null || viewerId == null
    ? Promise.resolve(null)
    : replied(question, {
        kind: RecollectionReply.ANSWERED,
        outcome: {
          answer: answers.join('\n'),
          hint: recollectionTexts.thanksHint(family().reviewerName),
          title: recollectionTexts.thanks(firstName(viewerId)),
        },
        send: () => sendAnswers(question, findPerson(viewerId)?.name ?? '', answers),
      });
}

export function sendUnknown(): Promise<SentReply | null> {
  const { question } = recollectionStore.current();
  return question == null
    ? Promise.resolve(null)
    : replied(question, {
        kind: RecollectionReply.UNKNOWN,
        outcome: {
          answer: null,
          hint: recollectionTexts.unknownHint,
          title: recollectionTexts.unknownDone,
        },
        send: () => sendReply(question.id, RecollectionReply.UNKNOWN),
      });
}

function change(changes: Partial<RecollectionState>): void {
  recollectionStore.change({ ...recollectionStore.current(), ...changes });
}

function nextQuestion(replies: Replies): Recollection | null {
  const viewerId = answererId();
  return viewerId == null ? null : nextRecollection(viewerId, replies, new Date());
}

function remember(kind: RecollectionReply, closedId: string | null): void {
  const { closedIds, given } = recollectionStore.current().replies;
  change({
    replies: {
      closedIds: closedId == null ? closedIds : [...closedIds, closedId],
      given: [...given, { createdAt: new Date().toISOString(), kind }],
    },
  });
}

async function replied(
  question: Recollection,
  { kind, outcome, send }: Reply,
): Promise<SentReply | null> {
  if (work.isBusy) {
    return null;
  }
  work.isBusy = true;
  const failure = await send();
  work.isBusy = false;
  if (failure != null) {
    return { failure, outcome: null };
  }
  remember(kind, question.id);
  const { replies } = recollectionStore.current();
  const next = nextQuestion(replies);
  change({ question: next });
  const hasAnother = next != null && canAskAnother(replies, new Date());
  return { failure, outcome: { ...outcome, hasAnother } };
}

type FailedReply = { failure: string; outcome: null };

type LoadedQuestion = { failure: string | null };

type NextOffer = { hasAnother: boolean };

type RecollectionState = { isOffered: boolean; question: Recollection | null; replies: Replies };

type Reply = {
  kind: RecollectionReply.ANSWERED | RecollectionReply.UNKNOWN;
  outcome: ReplyTexts;
  send: () => Promise<string | null>;
};

export type ReplyOutcome = NextOffer & ReplyTexts;

type ReplyTexts = { answer: string | null; hint: string; title: string };

type SentReply = FailedReply | StoredReply;

type StoredReply = { failure: null; outcome: ReplyOutcome };
