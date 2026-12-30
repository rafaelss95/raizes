import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { closestElement, isHidden } from '#source/client/controls/elements';
import { showToast } from '#source/client/controls/messages';
import { closeSelects, syncSelects } from '#source/client/controls/select-menu';
import { focusDialog, returnFocus } from '#source/client/dialogs/dialog-focus';
import { confirmDiscard, rememberFormValues } from '#source/client/dialogs/discard-confirmation';
import { hideHypotheses, returnToHypotheses } from '#source/client/dialogs/list-dialogs';
import { syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { isGuest } from '#source/client/family/family-store';
import { listenToFormDialog } from '#source/client/forms/form-dialog';
import { showFormError, showFormStatus } from '#source/client/forms/form-status';
import {
  chosenSenderName,
  firstFieldOf,
  focusSenderName,
  setUpSender,
} from '#source/client/forms/sender';
import { postSuggestion, submitForm } from '#source/client/forms/submission';
import { elementOf } from '#source/client/page/dom';
import { formCopy, hypothesisCopy } from '#source/client/texts/forms-texts';
import { SuggestionAction, SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

const APPROVAL: string = SuggestionAction.APPROVE;
const FORM = 'hypothesis';
const SPACE_PATTERN = /\s+/gu;
const review: Review = { hypothesis: null, isFromList: false };

export function startHypothesisForm(): void {
  const rows = [
    ...document.querySelectorAll<HTMLElement>('[data-element="hypotheses-modal"] .row'),
  ];
  for (const row of isGuest() ? [] : rows) {
    addReviewButton(row, hypothesisOf(row));
  }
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
  registerWindow(WindowName.HYPOTHESIS, {
    close: closeForAddress,
    open: (id) => {
      rows
        .find(({ dataset }) => dataset.hypothesisId === id)
        ?.querySelector<HTMLElement>('.hypothesis-button')
        ?.click();
    },
  });
  listenToFormDialog({ closeWithQuestion, form: FORM, submit: submitReview });
}

function actionField(): HTMLSelectElement {
  return elementOf('hypothesis-action', HTMLSelectElement);
}

function addReviewButton(row: HTMLElement, hypothesis: ReviewedHypothesis): void {
  const title = row.querySelector('.row-title');
  const badge = title?.querySelector('.badge-corner');
  if (title == null || badge == null) {
    return;
  }
  const button = document.createElement('button');
  button.className = 'hypothesis-button';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  const nodes = [...title.childNodes];
  button.append(...nodes.slice(0, nodes.indexOf(badge)));
  badge.before(button);
  row.classList.add('hypothesis');
  button.addEventListener('click', () => {
    openReview(hypothesis, button);
  });
  row.addEventListener('click', (event) => {
    if (closestElement(event, 'a, button, details') == null) {
      button.click();
    }
  });
}

function closeReview(): void {
  closeSelects();
  reviewDialog().hidden = true;
  closedWindow(WindowName.HYPOTHESIS);
  if (review.isFromList) {
    returnToHypotheses();
  }
  syncScrollLock();
  returnFocus(reviewDialog());
}

function leaveForAddress(): void {
  review.isFromList = false;
  closeReview();
}

function hypothesisOf(row: HTMLElement): ReviewedHypothesis {
  const title = row.querySelector('.row-title')?.cloneNode(true);
  if (title instanceof Element) {
    title.querySelector('.badge-corner')?.remove();
  }
  return {
    branch: row.querySelector('.lead')?.textContent.trim() ?? '',
    id: row.dataset.hypothesisId ?? '',
    isInTree: row.querySelector('.badge.warning') == null,
    title: (title?.textContent ?? '').replaceAll(SPACE_PATTERN, ' ').trim(),
  };
}

function isApproval(): boolean {
  return actionField().value === APPROVAL;
}

function messageField(): HTMLTextAreaElement {
  return elementOf('hypothesis-message', HTMLTextAreaElement);
}

function openReview(hypothesis: ReviewedHypothesis, button: HTMLElement): void {
  review.hypothesis = hypothesis;
  review.isFromList = !isHidden(elementOf('hypotheses-modal', HTMLElement));
  openedWindow(WindowName.HYPOTHESIS, hypothesis.id);
  hideHypotheses();
  elementOf('hypothesis-branch', HTMLElement).textContent = hypothesis.branch;
  elementOf('hypothesis-meaning', HTMLElement).textContent = hypothesis.isInTree
    ? hypothesisCopy.insideTree
    : hypothesisCopy.outsideTree;
  elementOf('hypothesis-name', HTMLElement).textContent = hypothesis.title;
  setUpSender(FORM);
  actionField().value = SuggestionAction.APPROVE;
  syncDetailLabel();
  syncSelects();
  messageField().value = '';
  showFormStatus(FORM, null);
  elementOf('hypothesis-send', HTMLButtonElement).disabled = false;
  reviewDialog().hidden = false;
  focusDialog(reviewDialog(), button);
  firstFieldOf(FORM).focus({ preventScroll: true });
  rememberFormValues(FORM);
}

function reviewDialog(): HTMLElement {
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
      if (!hasNewDraft && review.hypothesis === hypothesis && !isHidden(reviewDialog())) {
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

type Review = { hypothesis: ReviewedHypothesis | null; isFromList: boolean };

type ReviewedHypothesis = { branch: string; id: string; isInTree: boolean; title: string };
