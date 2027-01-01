import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import type { ShownChange } from '#source/client/proposals/proposal-changes';
import { ChangeState } from '#source/client/proposals/change-state';
import { shownChanges } from '#source/client/proposals/proposal-changes';
import { readProposal } from '#source/client/proposals/read-proposal';
import { HYPOTHESIS_TEXT } from '#source/client/texts/proposal-texts';
import { ChangeKind, Relation } from '#source/client/tree-changes/change-types';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';
import { birthChange, childChange, proposalText } from '#tests/support/sample-proposal';
import { addition, birthEdit } from '#tests/support/tree-entries';

const family: Family = { ...sampleFamily, hypotheses: sampleHypotheses };
const [knownId = ''] = sampleHypotheses.map(({ id }) => id);

function shownWith(...changes: ReadonlyArray<object>): ReadonlyArray<ShownChange> {
  const proposed = changes.map((change) => ({ change, isDoubtful: false, quote: 'Nico' }));
  const { proposal } = readProposal(proposalText({ changes: [childChange, ...proposed] }), family);
  return proposal == null
    ? []
    : shownChanges(proposal, { answers: new Map(), chosen: new Set(['0']), family }).slice(1);
}

test('tells the change in words, with what the record has today', () => {
  const [birth] = shownWith(birthEdit);
  expect(birth?.title).toBe('Nascimento de Gil Lago Filho');
  expect(birth?.lines).toMatchObject([{ before: 'n. 01/02/1930' }]);
  expect(shownWith(birthChange.change).at(0)?.state).toBe(ChangeState.OPEN);
});

test('closes what no longer fits, or is already there', () => {
  const mother = addition(Relation.MOTHER, {
    person: { ...childChange.change.person, id: 'added-00000009' },
    relativeId: 'father',
  });
  const removal = { hypothesisId: knownId, kind: ChangeKind.HYPOTHESIS, title: 'Clue' };
  const shown = shownWith(mother, removal, { ...removal, hypothesisId: 'gone' });
  expect(shown.map(({ state }) => state)).toStrictEqual([
    ChangeState.BLOCKED,
    ChangeState.OPEN,
    ChangeState.DONE,
  ]);
  expect(shown.at(1)?.title).toBe(HYPOTHESIS_TEXT);
});
