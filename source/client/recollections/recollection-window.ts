import '#source/client/styles/recollections.css';
import type { Recollection } from '#source/client/recollections/recollections';
import type { Replies } from '#source/client/recollections/replies-client';
import { currentPermissions } from '#source/client/access/access-role';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { isViewerLinked } from '#source/client/app/start-person';
import { currentViewerId } from '#source/client/app/viewer';
import { ignoreFailure } from '#source/client/controls/elements';
import { family, findPerson, isGuest } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { writtenForm } from '#source/client/forms/written-form';
import { elementOf } from '#source/client/page/dom';
import { readAnswer } from '#source/client/recollections/read-answer';
import {
  cardHtml,
  emptyHtml,
  loadingHtml,
  outcomeHtml,
  questionHtml,
} from '#source/client/recollections/recollection-markup';
import {
  canAskAnother,
  canOffer,
  nextRecollection,
} from '#source/client/recollections/recollection-pace';
import { loadReplies, sendReply } from '#source/client/recollections/replies-client';
import { sendAnswers } from '#source/client/recollections/send-answers';
import { retryHtml } from '#source/client/suggestions/suggestions-markup';
import { recollectionTexts } from '#source/client/texts/recollection-texts';
import {
  closeSheet,
  isSheetOpen,
  listenToSheet,
  showSheet,
  startSheet,
} from '#source/client/windows/sheet';
import { RecollectionReply } from '#source/infrastructure/wire-format';

const sheet = { element: 'recollection-modal', name: WindowName.RECOLLECTION };
const screen: RecollectionScreen = {
  isBusy: false,
  question: null,
  replies: { closedIds: [], given: [] },
};

export function startRecollections(): void {
  registerPageActions({ offerRecollection, openRecollection });
  startSheet(sheet, openRecollection);
  listenToSheet(sheet, pressButton, sendWritten);
  cardElement().addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button?.dataset.answer != null) {
      openRecollection();
    } else if (button?.dataset.later != null) {
      postpone();
    }
  });
}

function answererId(): string | null {
  const { canSend } = currentPermissions();
  return canSend && isViewerLinked() && !isGuest() ? currentViewerId() : null;
}

async function answer(answers: ReadonlyArray<string>): Promise<void> {
  const { isBusy, question } = screen;
  const viewerId = answererId();
  if (isBusy || question == null || viewerId == null) {
    return;
  }
  screen.isBusy = true;
  showStatus(recollectionTexts.sending, false);
  const failure = await sendAnswers(question, findPerson(viewerId)?.name ?? '', answers);
  screen.isBusy = false;
  if (failure != null) {
    showStatus(failure, true);
    return;
  }
  remember(RecollectionReply.ANSWERED, question.id);
  showOutcome({
    answer: answers.join('\n'),
    hint: recollectionTexts.thanksHint(family().reviewerName),
    title: recollectionTexts.thanks(firstName(viewerId)),
  });
}

function bodyElement(): HTMLElement {
  return elementOf('recollection-body', HTMLElement);
}

function cardElement(): HTMLElement {
  return elementOf('recollection-card', HTMLElement);
}

async function load(): Promise<string | null> {
  const { failure, replies } = await loadReplies();
  if (failure == null) {
    screen.replies = replies;
    screen.question = nextQuestion();
  }
  return failure;
}

function nextQuestion(): Recollection | null {
  const viewerId = answererId();
  return viewerId == null ? null : nextRecollection(viewerId, screen.replies, new Date());
}

function offerRecollection(): void {
  if (answererId() != null) {
    offerCard().catch(ignoreFailure);
  }
}

async function offerCard(): Promise<void> {
  const failure = await load();
  const { question, replies } = screen;
  const viewerId = answererId();
  const isFree = openWindows().size === 0;
  if (failure == null && question != null && viewerId != null && isFree) {
    const card = cardElement();
    card.hidden = !canOffer(replies, new Date());
    card.innerHTML = cardHtml(viewerId, question);
  }
}

function openRecollection(): void {
  cardElement().hidden = true;
  bodyElement().innerHTML = loadingHtml();
  showSheet(sheet);
  openLoaded().catch(ignoreFailure);
}

async function openLoaded(): Promise<void> {
  const failure = await load();
  if (!isSheetOpen(sheet)) {
    return;
  }
  if (failure == null) {
    showQuestion();
  } else {
    bodyElement().innerHTML = retryHtml(failure);
  }
}

function postpone(): void {
  cardElement().hidden = true;
  closeSheet(sheet);
  pageAction('showToast')(recollectionTexts.laterDone);
  const { question } = screen;
  if (question != null) {
    remember(RecollectionReply.LATER, null);
    sendReply(question.id, RecollectionReply.LATER).catch(ignoreFailure);
  }
}

function pressButton({ dataset }: HTMLButtonElement): void {
  if (dataset.choice != null) {
    answer([dataset.choice]).catch(ignoreFailure);
  } else if (dataset.unknown != null) {
    sendUnknown().catch(ignoreFailure);
  } else if (dataset.later != null) {
    postpone();
  } else if (dataset.another != null) {
    showQuestion();
  } else if (dataset.retry != null) {
    openRecollection();
  }
}

function remember(kind: RecollectionReply, closedId: string | null): void {
  const { closedIds, given } = screen.replies;
  screen.replies = {
    closedIds: closedId == null ? closedIds : [...closedIds, closedId],
    given: [...given, { createdAt: new Date().toISOString(), kind }],
  };
}

async function sendUnknown(): Promise<void> {
  const { isBusy, question } = screen;
  if (isBusy || question == null) {
    return;
  }
  screen.isBusy = true;
  const failure = await sendReply(question.id, RecollectionReply.UNKNOWN);
  screen.isBusy = false;
  if (failure != null) {
    showStatus(failure, true);
    return;
  }
  remember(RecollectionReply.UNKNOWN, question.id);
  showOutcome({
    answer: null,
    hint: recollectionTexts.unknownHint,
    title: recollectionTexts.unknownDone,
  });
}

async function sendWritten(): Promise<void> {
  const { question } = screen;
  if (question == null) {
    return;
  }
  const { answers, problem } = readAnswer(writtenForm(bodyElement()), question.kind, new Date());
  if (problem == null) {
    await answer(answers);
  } else {
    showStatus(problem, true);
  }
}

function showOutcome({ answer: given, hint, title }: ShownOutcome): void {
  screen.question = nextQuestion();
  if (!isSheetOpen(sheet)) {
    return;
  }
  const hasAnother = screen.question != null && canAskAnother(screen.replies, new Date());
  bodyElement().innerHTML = outcomeHtml({ answer: given, hasAnother, hint, title });
  bodyElement().scrollTo(0, 0);
}

function showQuestion(): void {
  const { question } = screen;
  const viewerId = answererId();
  bodyElement().innerHTML =
    question == null || viewerId == null ? emptyHtml() : questionHtml(viewerId, question);
  bodyElement().scrollTo(0, 0);
}

function showStatus(text: string, isError: boolean): void {
  const status = elementOf('recollection-status', HTMLElement);
  status.textContent = text;
  status.classList.toggle('recollection-error', isError);
}

type RecollectionScreen = { isBusy: boolean; question: Recollection | null; replies: Replies };

type ShownOutcome = { answer: string | null; hint: string; title: string };
