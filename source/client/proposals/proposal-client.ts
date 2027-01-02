import type { ApprovedChange } from '#source/client/proposals/proposal-changes';
import type { Proposal, ProposalPicture } from '#source/client/proposals/read-proposal';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import { callApi } from '#source/client/app/api-client';
import { markTreeChange, sendTreeChange } from '#source/client/tree-changes/changes-client';

export async function sendProposal(
  { document, pictures }: Proposal,
  changes: ReadonlyArray<ApprovedChange>,
  { entryIdOf, onStep }: Sending,
): Promise<SentProposal> {
  const stepCount = pictures.length + changes.length;
  for (const [index, picture] of pictures.entries()) {
    onStep(index + 1, stepCount);
    const failure = await sendPicture(document.sheets[index]?.file ?? '', picture);
    if (failure != null) {
      return { active: null, failure };
    }
  }
  let active: ReadonlyArray<TreeEntry> | null = null;
  for (const [index, { change, id }] of changes.entries()) {
    onStep(pictures.length + index + 1, stepCount);
    const sent = await sendTreeChange({ change, id: entryIdOf(id), message: '', suggestionId: '' });
    if (sent.active == null) {
      return { active, failure: sent.failure };
    }
    ({ active } = sent);
  }
  return { active, failure: null };
}

export async function undoProposal(ids: ReadonlyArray<string>): Promise<SentProposal> {
  let active: ReadonlyArray<TreeEntry> | null = null;
  for (const id of ids.toReversed()) {
    const undone = await markTreeChange(id, true);
    if (undone.active == null) {
      return { active, failure: undone.failure };
    }
    ({ active } = undone);
  }
  return { active, failure: null };
}

async function sendPicture(path: string, { bytes, kind }: ProposalPicture): Promise<string | null> {
  const picture = Uint8Array.from(atob(bytes), (character) => character.codePointAt(0) ?? 0);
  const { failure } = await callApi(path, {
    body: new Blob([picture], { type: kind }),
    headers: { 'content-type': kind },
    method: 'PUT',
  });
  return failure;
}

type Sending = {
  entryIdOf: (id: string) => string;
  onStep: (stepNumber: number, stepCount: number) => void;
};

type SentProposal = { active: ReadonlyArray<TreeEntry> | null; failure: string | null };
