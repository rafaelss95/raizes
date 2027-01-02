import type { ShownChange } from '#source/client/proposals/proposal-changes';
import type { TextRange } from '#source/client/proposals/proposal-reading';
import type { Proposal } from '#source/client/proposals/read-proposal';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { ignoreFailure } from '#source/client/controls/elements';
import { StatusTone } from '#source/client/design-system/form';
import { family } from '#source/client/family/family-store';
import { ChangeState } from '#source/client/proposals/change-state';
import { PictureView } from '#source/client/proposals/picture-view';
import { approvedChanges, shownChanges } from '#source/client/proposals/proposal-changes';
import { sendProposal, undoProposal } from '#source/client/proposals/proposal-client';
import { readProposal } from '#source/client/proposals/read-proposal';
import { approvedText, savingText } from '#source/client/texts/proposal-texts';
import { doneText } from '#source/client/texts/tree-changes-texts';
import { builtFamily, showSavedEntries } from '#source/client/tree-changes/changes-store';

export enum SendState {
  IDLE = 'idle',
  SENDING = 'sending',
  SENT = 'sent',
  STOPPED = 'stopped',
}

const busyStates: ReadonlySet<SendState> = new Set([SendState.SENDING, SendState.SENT]);
const firstLine: TextRange = { end: 1, start: 0 };
const quietStatus = { text: '', tone: StatusTone.QUIET };
const startState: ProposalState = {
  isReading: false,
  isRetrying: false,
  problem: null,
  review: null,
  reviewNumber: 0,
  status: quietStatus,
};
export const proposalStore = new Store(startState);

export async function approve(openAnswer: string | null): Promise<void> {
  const { writingId } = proposalStore.current().review ?? {};
  if (openAnswer != null && writingId != null) {
    writeAnswer(writingId, openAnswer);
  }
  const { review } = proposalStore.current();
  if (review != null && !isBusy(review)) {
    await send(review);
  }
}

export function beginProposal(): void {
  const { review } = proposalStore.current();
  const isSent = review?.state === SendState.SENT;
  change({ isRetrying: false, problem: null, review: isSent ? null : review, status: quietStatus });
}

export function chooseChange(id: string, isChosen: boolean): void {
  changeReview(({ chosen }) => {
    const others = [...chosen].filter((other) => other !== id);
    return { chosen: new Set(isChosen ? [...others, id] : others) };
  });
  change({ isRetrying: false });
}

export function lookAt(active: TextRange): void {
  changeReview(() => ({ active, view: PictureView.PHRASE }));
}

export async function openFile(file: File): Promise<void> {
  if (isBusy(proposalStore.current().review)) {
    return;
  }
  change({ isReading: true });
  const { problem, proposal } = readProposal(await file.text(), family());
  change({
    isReading: false,
    isRetrying: false,
    problem,
    review: proposal == null ? null : startingReview(proposal),
    reviewNumber: proposalStore.current().reviewNumber + 1,
    status: quietStatus,
  });
}

export function readyIds(
  changes: ReadonlyArray<ShownChange>,
  { chosen }: Review,
): ReadonlySet<string> {
  return new Set(
    changes.flatMap(({ id, state }) => (state === ChangeState.OPEN && chosen.has(id) ? [id] : [])),
  );
}

export function shownIn({ answers, chosen, proposal }: Review): ReadonlyArray<ShownChange> {
  return shownChanges(proposal, { answers, chosen, family: family() });
}

export function showView(view: PictureView): void {
  changeReview(() => ({ view }));
}

export function startWriting(writingId: string): void {
  changeReview(() => ({ writingId }));
}

export function writeAnswer(id: string, answer: string): void {
  changeReview(({ answers }) => {
    const others = [...answers].filter(([other]) => other !== id);
    return {
      answers: new Map(answer.length === 0 ? others : [...others, [id, answer]]),
      writingId: null,
    };
  });
  change({ isRetrying: false });
}

function change(changes: Partial<ProposalState>): void {
  proposalStore.change({ ...proposalStore.current(), ...changes });
}

function changeReview(changesOf: (review: Review) => Partial<Review>): void {
  const { review } = proposalStore.current();
  if (review != null) {
    change({ review: { ...review, ...changesOf(review) } });
  }
}

function isBusy(review: Review | null): boolean {
  return review != null && busyStates.has(review.state);
}

async function send(review: Review): Promise<void> {
  const { entryIds, proposal } = review;
  const sent = review.sent ?? sentBy(review);
  changeReview(() => ({ sent, state: SendState.SENDING }));
  const { active, failure } = await sendProposal(proposal, sent.changes, {
    entryIdOf: (id) => {
      const known = entryIds.get(id) ?? crypto.randomUUID();
      entryIds.set(id, known);
      return known;
    },
    onStep: (stepNumber, stepCount) =>
      change({ status: { text: savingText(stepNumber, stepCount), tone: StatusTone.QUIET } }),
  });
  if (active != null) {
    showSavedEntries(active);
  }
  if (failure != null) {
    const isStarted = active != null;
    changeReview(() => ({
      sent: isStarted ? sent : null,
      state: isStarted ? SendState.STOPPED : SendState.IDLE,
    }));
    change({ isRetrying: true, status: { text: failure, tone: StatusTone.ERROR } });
    return;
  }
  changeReview(() => ({ state: SendState.SENT }));
  closeWindow(WindowName.PROPOSAL);
  const ids = sent.changes.flatMap(({ id }) => entryIds.get(id) ?? []);
  pageAction('showNotice')(approvedText(sent.changeCount), () => {
    undo(ids).catch(ignoreFailure);
  });
}

function sentBy(review: Review): SentReview {
  const { answers, proposal } = review;
  const chosen = readyIds(shownIn(review), review);
  const changes = approvedChanges(proposal, {
    answers,
    built: builtFamily(),
    chosen,
    family: family(),
  });
  return { changeCount: chosen.size, changes };
}

function startingReview(proposal: Proposal): Review {
  const [first = null] = proposal.changes;
  const [person = null] = proposal.people;
  return {
    active: first?.range ?? person?.range ?? firstLine,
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

type ProposalState = {
  isReading: boolean;
  isRetrying: boolean;
  problem: string | null;
  review: Review | null;
  reviewNumber: number;
  status: ShownStatus;
};

export type Review = {
  active: TextRange;
  answers: ReadonlyMap<string, string>;
  chosen: ReadonlySet<string>;
  entryIds: Map<string, string>;
  proposal: Proposal;
  sent: SentReview | null;
  state: SendState;
  view: PictureView;
  writingId: string | null;
};

type SentReview = { changeCount: number; changes: ReturnType<typeof approvedChanges> };

type ShownStatus = { text: string; tone: StatusTone };
