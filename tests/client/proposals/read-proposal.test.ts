import { expect, test } from 'vitest';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { DocumentAccess } from '#source/client/family/document-access';
import { readProposal } from '#source/client/proposals/read-proposal';
import { proposalProblems, wrongPhraseText } from '#source/client/texts/proposal-texts';
import { sampleFamily } from '#tests/support/sample-family';
import {
  birthChange,
  childChange,
  proposalText,
  writtenDocument,
} from '#tests/support/sample-proposal';
import { sampleDocument } from '#tests/support/scene-family';
import { correctionEntry } from '#tests/support/tree-entries';

const {
  passages: [passage],
  record: {
    people: [child],
  },
  sheets: [sheet],
} = writtenDocument;

function problemWith(changes: JsonRecord): string | null {
  return readProposal(proposalText(changes), sampleFamily).problem;
}

function withDocument(changes: JsonRecord): JsonRecord {
  return { document: { ...writtenDocument, ...changes } };
}

test('reads what the paper says and finds the place of each phrase', () => {
  const { problem, proposal } = readProposal(proposalText(), sampleFamily);
  expect(problem).toBeNull();
  expect(proposal?.document.record).toStrictEqual(writtenDocument.record);
  expect(proposal?.changes.map(({ isDoubtful }) => isDoubtful)).toStrictEqual([false, false, true]);
  expect(proposal?.reading.text).toContain('son of Gil Lago born in 1931');
  expect(proposal?.document.sheets).toMatchObject([
    { offset: 0, page: [0, 0, sheet?.width, sheet?.height] },
  ]);
});

test.each([
  ['another file', { version: 2 }, proposalProblems.otherFile],
  ['no picture', { pictures: [] }, proposalProblems.missingPicture],
  [
    'another kind of picture',
    { pictures: ['data:image/svg+xml;base64,AA=='] },
    proposalProblems.missingPicture,
  ],
  ['a document without a title', withDocument({ title: '' }), proposalProblems.brokenDocument],
  ['a document without lines', withDocument({ passages: [] }), proposalProblems.brokenDocument],
  [
    'a passage on no sheet',
    withDocument({ passages: [{ ...passage, sheet: 3 }] }),
    proposalProblems.brokenDocument,
  ],
  [
    'a sheet without a size',
    withDocument({ sheets: [{ height: 0, width: 5 }] }),
    proposalProblems.brokenDocument,
  ],
  [
    'a closed document',
    withDocument({ access: DocumentAccess.LOCKED }),
    proposalProblems.brokenDocument,
  ],
  ['an unknown owner', withDocument({ ownerIds: ['nobody'] }), proposalProblems.unknownPerson],
  [
    'a person before they enter',
    { changes: [birthChange, childChange] },
    proposalProblems.unknownPerson,
  ],
  [
    'a change of another kind',
    { changes: [{ ...birthChange, change: correctionEntry }] },
    proposalProblems.brokenChange,
  ],
  [
    'a phrase that is not there',
    { changes: [{ ...childChange, quote: 'son of Beto' }] },
    wrongPhraseText('son of Beto'),
  ],
  ['a doubt without its question', { doubts: [] }, proposalProblems.brokenDoubt],
  [
    'a cited person that is not there',
    withDocument({ record: { facts: [], people: [{ ...child, name: 'Beto' }] } }),
    proposalProblems.brokenPerson,
  ],
])('refuses %s', (_case, changes, problem) => {
  expect(problemWith(changes)).toBe(problem);
});

test('refuses what is not a proposal, and a document that is already there', () => {
  expect(readProposal('not json', sampleFamily).problem).toBe(proposalProblems.otherFile);
  const documents = [{ ...sampleDocument, id: writtenDocument.id }];
  expect(readProposal(proposalText(), { ...sampleFamily, documents }).problem).toBe(
    proposalProblems.alreadyInTree,
  );
});
