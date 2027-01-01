import '#source/client/styles/proposal.css';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { PicturePlace, TextRange } from '#source/client/proposals/proposal-reading';
import type { Proposal } from '#source/client/proposals/read-proposal';
import { loadRole } from '#source/client/access/access-client';
import { adminBadgeHtml } from '#source/client/access/admin-badge';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import {
  closeSheet,
  isSheetOpen,
  listenToSheet,
  showSheet,
  startSheet,
} from '#source/client/dialogs/sheet';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { ChangeState } from '#source/client/proposals/change-state';
import { approvedChanges, shownChanges } from '#source/client/proposals/proposal-changes';
import { sendProposal, undoProposal } from '#source/client/proposals/proposal-client';
import {
  changesHtml,
  chooserHtml,
  doubtsHtml,
  footHtml,
  PARTS_HTML,
  peopleHtml,
  placeNoteHtml,
  titleHtml,
  writtenHtml,
} from '#source/client/proposals/proposal-markup';
import {
  pictureHtml,
  PictureView,
  pictureViewOrNull,
} from '#source/client/proposals/proposal-picture';
import { lineRange, placeOf } from '#source/client/proposals/proposal-reading';
import { readProposal } from '#source/client/proposals/read-proposal';
import { loadingHtml, retryHtml } from '#source/client/suggestions/suggestions-markup';
import { approvedText, proposalTexts, savingText } from '#source/client/texts/proposal-texts';
import { doneText } from '#source/client/texts/tree-changes-texts';
import { builtFamily, showSavedEntries } from '#source/client/tree-changes/changes-store';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

enum SendState {
  IDLE = 'idle',
  SENDING = 'sending',
  STOPPED = 'stopped',
}

const firstLine: TextRange = { end: 1, start: 0 };
const sheet = { element: 'proposal-modal', name: WindowName.PROPOSAL };
const screen: ProposalScreen = { review: null };

export function startProposal(): void {
  registerPageActions({ openProposal });
  startSheet(sheet, openProposal);
  listenToSheet(sheet, pressButton, keepAnswer);
  const modal = elementOf(sheet.element, HTMLElement);
  modal.addEventListener('change', ({ target }) => {
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    const { proposed } = target.dataset;
    if (proposed != null) {
      choose(proposed, target.checked);
    } else if (target.type === 'file') {
      const [file = null] = target.files ?? [];
      openFile(file).catch(ignoreFailure);
    }
  });
  modal.addEventListener('click', ({ target }) => {
    pressLine(target);
  });
  modal.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && pressLine(event.target)) {
      event.preventDefault();
    }
  });
}

async function approve(): Promise<void> {
  keepOpenAnswer();
  if (screen.review != null) {
    await send(screen.review);
  }
}

function bodyElement(): HTMLElement {
  return elementOf('proposal-body', HTMLElement);
}

function choose(id: string, isChosen: boolean): void {
  const { review } = screen;
  if (review == null) {
    return;
  }
  if (isChosen) {
    review.chosen.add(id);
  } else {
    review.chosen.delete(id);
  }
  drawChanges(review);
  bodyElement().querySelector<HTMLElement>(`[data-proposed="${id}"]`)?.focus();
}

function drawChanges(review: Review): void {
  const { answers, chosen, proposal } = review;
  const shown = shownChanges(proposal, { answers, chosen, family: family() });
  const isLocked = review.state !== SendState.IDLE;
  partElement('changes').innerHTML = changesHtml(shown, answers, { chosen, isLocked });
  elementOf('proposal-foot', HTMLElement).innerHTML = footHtml(readyIds(review).size);
}

function drawChooser(problem: string | null): void {
  delete elementOf('proposal-modal', HTMLElement).dataset.hasProposal;
  bodyElement().innerHTML = chooserHtml(problem);
  elementOf('proposal-picture', HTMLElement).replaceChildren();
  elementOf('proposal-foot', HTMLElement).replaceChildren();
  showStatus('', false);
}

function drawDoubts({ answers, proposal, state, writingId }: Review): void {
  const isLocked = state !== SendState.IDLE;
  const element = partElement('doubts');
  element.innerHTML = doubtsHtml(proposal.doubts, answers, { isLocked, writingId }) ?? '';
  element.hidden = proposal.doubts.length === 0;
}

function drawPicture({ active, proposal, view }: Review): void {
  const place = pictureTo(proposal, active);
  const element = elementOf('proposal-picture', HTMLElement);
  element.dataset.view = view;
  element.innerHTML = pictureHtml(proposal, place, view);
}

function drawReview(review: Review): void {
  const { answers, proposal } = review;
  elementOf('proposal-modal', HTMLElement).dataset.hasProposal = '';
  bodyElement().innerHTML = PARTS_HTML;
  partElement('title').innerHTML = titleHtml(proposal);
  partElement('people').innerHTML = peopleHtml(proposal.people, answers, family());
  partElement('note').innerHTML = placeNoteHtml(proposal);
  drawWritten(review);
  drawDoubts(review);
  drawChanges(review);
  drawPicture(review);
  showStatus('', false);
}

function drawWritten({ active, answers, proposal }: Review): void {
  partElement('written').innerHTML = writtenHtml(proposal.reading, active, answers);
}

async function keepAnswer(): Promise<void> {
  keepOpenAnswer();
  await Promise.resolve();
}

function keepOpenAnswer(): void {
  const { review } = screen;
  if (review?.writingId != null) {
    const answer = elementOf('proposal-answer', HTMLInputElement).value.trim();
    writeAnswer(review, review.writingId, answer);
  }
}

function kept(review: Review, changes: Partial<Review>): Review {
  const next = { ...review, ...changes };
  screen.review = next;
  return next;
}

function look(review: Review, range: TextRange): void {
  const next = kept(review, { active: range, view: PictureView.PHRASE });
  drawPicture(next);
  drawWritten(next);
}

async function openForOwner(): Promise<void> {
  const { failure, profile } = await loadRole();
  if (!isSheetOpen(sheet)) {
    return;
  }
  elementOf('proposal-mark', HTMLElement).innerHTML = adminBadgeHtml(true);
  if (failure != null) {
    bodyElement().innerHTML = retryHtml(failure);
  } else if (!isOwnerProfile(profile)) {
    closeSheet(sheet);
  } else if (screen.review == null) {
    drawChooser(null);
  } else {
    drawReview(screen.review);
  }
}

function openProposal(): void {
  showSheet(sheet);
  bodyElement().innerHTML = loadingHtml();
  openForOwner().catch(ignoreFailure);
}

async function openFile(file: File | null): Promise<void> {
  if (file == null || screen.review?.state === SendState.SENDING) {
    return;
  }
  bodyElement().innerHTML = `<p class="sheet-message" role="status">${proposalTexts.opening}</p>`;
  const { problem, proposal } = readProposal(await file.text(), family());
  if (proposal == null) {
    screen.review = null;
    drawChooser(problem);
    return;
  }
  screen.review = startingReview(proposal);
  drawReview(screen.review);
  bodyElement().scrollTo(0, 0);
}

function partElement(name: string): HTMLElement {
  return elementOf(`proposal-part-${name}`, HTMLElement);
}

function pictureTo({ document, reading }: Proposal, range: TextRange): PicturePlace {
  const [first] = document.sheets;
  return placeOf(reading, range) ?? { box: first?.page ?? [0, 0, 1, 1], sheet: 0 };
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { review } = screen;
  if (dataset.later != null) {
    closeSheet(sheet);
  } else if (dataset.retry != null) {
    openProposal();
  } else if (dataset.element === 'proposal-approve' && review?.state !== SendState.SENDING) {
    approve().catch(ignoreFailure);
  } else if (review != null) {
    pressInReview(review, dataset);
  }
}

function pressInReview(review: Review, dataset: DOMStringMap): void {
  const { changePlace, clearAnswer, doubtPlace, personPlace, write } = dataset;
  const { changes, doubts, people } = review.proposal;
  const range =
    changes.find(({ id }) => id === changePlace)?.range ??
    doubts.find(({ id }) => id === doubtPlace)?.range ??
    people.find((_person, index) => String(index) === personPlace)?.range;
  const view = pictureViewOrNull(dataset.pictureView);
  if (range != null) {
    look(review, range);
  } else if (view != null) {
    drawPicture(kept(review, { view }));
  } else if (write != null) {
    drawDoubts(kept(review, { writingId: write }));
    elementOf('proposal-answer', HTMLInputElement).focus();
  } else if (clearAnswer != null) {
    writeAnswer(review, clearAnswer, '');
  }
}

function pressLine(target: EventTarget | null): boolean {
  const { review } = screen;
  const line = target instanceof Element ? target.closest<HTMLElement>('[data-line]') : null;
  const lineIndex = line?.dataset.line;
  const range =
    review == null || lineIndex == null
      ? null
      : lineRange(review.proposal.reading, numberFrom(lineIndex));
  if (review == null || range == null) {
    return false;
  }
  look(review, range);
  bodyElement()
    .querySelector<HTMLElement>(`[data-line="${lineIndex ?? ''}"]`)
    ?.focus({ preventScroll: true });
  return true;
}

function readyIds({ answers, chosen, proposal }: Review): ReadonlySet<string> {
  const shown = shownChanges(proposal, { answers, chosen, family: family() });
  return new Set(
    shown.flatMap(({ id, state }) => (state === ChangeState.OPEN && chosen.has(id) ? [id] : [])),
  );
}

async function send(review: Review): Promise<void> {
  const { answers, entryIds, proposal } = review;
  const sent = review.sent ?? {
    changeCount: readyIds(review).size,
    changes: approvedChanges(proposal, {
      answers,
      built: builtFamily(),
      chosen: readyIds(review),
      family: family(),
    }),
  };
  const { changeCount, changes } = sent;
  const sending = kept(review, { sent, state: SendState.SENDING });
  drawDoubts(sending);
  drawChanges(sending);
  showBusy(true);
  const { active, failure } = await sendProposal(proposal, changes, {
    entryIdOf: (id) => {
      const known = entryIds.get(id) ?? crypto.randomUUID();
      entryIds.set(id, known);
      return known;
    },
    onStep: (stepNumber, stepCount) => {
      showStatus(savingText(stepNumber, stepCount), false);
    },
  });
  if (active != null) {
    showSavedEntries(active);
  }
  if (failure != null) {
    const isStarted = active != null;
    const stopped = kept(screen.review ?? sending, {
      sent: isStarted ? sent : null,
      state: isStarted ? SendState.STOPPED : SendState.IDLE,
    });
    drawDoubts(stopped);
    showBusy(false);
    showStatus(failure, true);
    return;
  }
  screen.review = null;
  closeSheet(sheet);
  const ids = changes.flatMap(({ id }) => entryIds.get(id) ?? []);
  pageAction('showNotice')(approvedText(changeCount), () => {
    undo(ids).catch(ignoreFailure);
  });
}

function showBusy(isBusy: boolean): void {
  const button = elementOf('proposal-approve', HTMLButtonElement);
  button.disabled = isBusy;
  if (!isBusy) {
    button.textContent = proposalTexts.retry;
  }
}

function showStatus(text: string, isError: boolean): void {
  const status = elementOf('proposal-status', HTMLElement);
  status.textContent = text;
  status.classList.toggle('error', isError);
}

function startingReview(proposal: Proposal): Review {
  const [change = null] = proposal.changes;
  const [first = null] = proposal.people;
  return {
    active: change?.range ?? first?.range ?? firstLine,
    answers: new Map(),
    chosen: new Set(proposal.changes.flatMap(({ id, isDoubtful }) => (isDoubtful ? [] : [id]))),
    entryIds: new Map(),
    proposal,
    sent: null,
    state: SendState.IDLE,
    view: PictureView.PHRASE,
    writingId: null,
  };
}

async function undo(ids: ReadonlyArray<string>): Promise<void> {
  const { active, failure } = await undoProposal(ids);
  if (active != null) {
    showSavedEntries(active);
  }
  pageAction('showToast')(failure ?? doneText(true));
}

function writeAnswer(review: Review, id: string, answer: string): void {
  if (answer.length === 0) {
    review.answers.delete(id);
  } else {
    review.answers.set(id, answer);
  }
  const next = kept(review, { writingId: null });
  partElement('people').innerHTML = peopleHtml(review.proposal.people, review.answers, family());
  drawWritten(next);
  drawDoubts(next);
  drawChanges(next);
}

type ProposalScreen = { review: Review | null };

type Review = {
  active: TextRange;
  answers: Map<string, string>;
  chosen: Set<string>;
  entryIds: Map<string, string>;
  proposal: Proposal;
  sent: SentReview | null;
  state: SendState;
  view: PictureView;
  writingId: string | null;
};

type SentReview = { changeCount: number; changes: ReturnType<typeof approvedChanges> };
