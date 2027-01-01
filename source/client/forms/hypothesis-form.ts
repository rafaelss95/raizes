import type { Hypothesis } from '#source/client/family/family-types';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  registerWindow,
  showWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { isHidden } from '#source/client/controls/elements';
import { showToast } from '#source/client/controls/messages';
import { closeSelects, enhanceSelect, syncSelects } from '#source/client/controls/select-menu';
import { family } from '#source/client/family/family-store';
import { showFormError, showFormStatus } from '#source/client/forms/form-status';
import { listenToFormWindow } from '#source/client/forms/form-window';
import {
  chosenSenderName,
  firstFieldOf,
  focusSenderName,
  setUpSender,
} from '#source/client/forms/sender';
import { postSuggestion, submitForm } from '#source/client/forms/submission';
import { elementOf } from '#source/client/page/dom';
import { formCopy, hypothesisCopy } from '#source/client/texts/forms-texts';
import { confirmDiscard, rememberFormValues } from '#source/client/windows/discard-confirmation';
import { syncScrollLock } from '#source/client/windows/scroll-lock';
import { focusWindow, returnFocus } from '#source/client/windows/window-focus';
import { SuggestionAction, SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

const APPROVAL: string = SuggestionAction.APPROVE;
const FORM = 'hypothesis';
const review: Review = { hypothesis: null, questionId: null };

function openHypothesisReview(id: string, questionId: string | null = null): void {
  const hypothesis = family().hypotheses.find((each) => each.id === id);
  if (hypothesis == null) {
    return;
  }
  const { branch, isClue, title } = hypothesis;
  Object.assign(review, { hypothesis, questionId });
  openedWindow(WindowName.HYPOTHESIS, id);
  closeWindow(WindowName.QUESTIONS);
  elementOf('hypothesis-branch', HTMLElement).textContent = branch;
  elementOf('hypothesis-meaning', HTMLElement).textContent = isClue
    ? hypothesisCopy.outsideTree
    : hypothesisCopy.insideTree;
  elementOf('hypothesis-name', HTMLElement).textContent = title;
  setUpSender(FORM);
  actionField().value = SuggestionAction.APPROVE;
  syncDetailLabel();
  syncSelects();
  messageField().value = '';
  showFormStatus(FORM, null);
  elementOf('hypothesis-send', HTMLButtonElement).disabled = false;
  reviewWindow().hidden = false;
  focusWindow(reviewWindow());
  firstFieldOf(FORM).focus({ preventScroll: true });
  rememberFormValues(FORM);
}

export function startHypothesisForm(): void {
  registerPageActions({ openHypothesisReview });
  enhanceSelect(actionField(), false);
  actionField().addEventListener('change', syncDetailLabel);
  const closeWithQuestion = (): void => {
    if (!confirmDiscard(FORM, closeReview)) {
      closeReview();
    }
  };
  const closeForAddress = (): void => {
    if (!confirmDiscard(FORM, leaveForAddress)) {
      leaveForAddress();
    }
  };
  registerWindow(WindowName.HYPOTHESIS, { close: closeForAddress, open: openHypothesisReview });
  listenToFormWindow({ closeWithQuestion, form: FORM, submit: submitReview });
}

function actionField(): HTMLSelectElement {
  return elementOf('hypothesis-action', HTMLSelectElement);
}

function closeReview(): void {
  closeSelects();
  reviewWindow().hidden = true;
  closedWindow(WindowName.HYPOTHESIS);
  returnFocus(reviewWindow());
  if (review.questionId != null) {
    showWindow(WindowName.QUESTIONS, review.questionId);
    document
      .querySelector<HTMLElement>(
        `[data-element="questions-body"] [data-hypothesis-id="${review.hypothesis?.id ?? ''}"]`,
      )
      ?.focus();
  }
  syncScrollLock();
}

function leaveForAddress(): void {
  review.questionId = null;
  closeReview();
}

function isApproval(): boolean {
  return actionField().value === APPROVAL;
}

function messageField(): HTMLTextAreaElement {
  return elementOf('hypothesis-message', HTMLTextAreaElement);
}

function reviewWindow(): HTMLElement {
  return elementOf('hypothesis-modal', HTMLElement);
}

async function submitReview(): Promise<void> {
  const author = chosenSenderName(FORM);
  const message = messageField().value.trim();
  const { hypothesis } = review;
  if (author.length === 0) {
    showFormError(FORM, formCopy.nameMissing);
    focusSenderName(FORM);
    return;
  }
  if (message.length === 0 && !isApproval()) {
    showFormError(FORM, hypothesisCopy.detailsMissing);
    return;
  }
  await submitForm({
    author,
    form: FORM,
    onSent: (hasNewDraft) => {
      if (!hasNewDraft && review.hypothesis === hypothesis && !isHidden(reviewWindow())) {
        closeReview();
      }
      showToast(hypothesisCopy.sent);
    },
    send: () =>
      postSuggestion({
        [wireFields.action]: actionField().value,
        [wireFields.author]: author,
        [wireFields.hypothesisId]: hypothesis?.id,
        [wireFields.hypothesisTitle]: hypothesis?.title,
        [wireFields.kind]: SuggestionKind.HYPOTHESIS,
        [wireFields.message]: message,
      }),
  });
}

function syncDetailLabel(): void {
  elementOf('hypothesis-detail-label', HTMLElement).textContent = isApproval()
    ? hypothesisCopy.optionalDetails
    : hypothesisCopy.requiredDetails;
}

type Review = { hypothesis: Hypothesis | null; questionId: string | null };
