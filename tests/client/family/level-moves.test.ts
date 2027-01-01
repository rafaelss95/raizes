import { expect, test } from 'vitest';
import { Evidence, Proof, ScaleLevel } from '#source/client/family/family-types';
import {
  levelChangesBetween,
  levelMove,
  LevelMove,
  levelSteps,
  writtenLevels,
} from '#source/client/family/level-moves';
import { familyWith } from '#tests/support/linked-family';

const CREATED_AT = '2030-02-01T12:00:00.000Z';

function levelsWith(changes: Parameters<typeof familyWith>[0]): ReturnType<typeof writtenLevels> {
  return writtenLevels(familyWith(changes).people);
}

const papers = levelsWith({
  child: { parentageEvidence: Evidence.PAPERS, parentageProof: Proof.PROBABLE },
});
const match = levelsWith({
  child: { parentageEvidence: Evidence.MATCH, parentageProof: Proof.PROBABLE },
});

test('writes the level of each parent', () =>
  expect(
    levelsWith({
      child: {
        parentageEvidence: Evidence.PAPERS,
        parentageProof: Proof.PROBABLE,
        strongerParent: { evidence: Evidence.MATCH, id: 'mother' },
      },
    }).child,
  ).toStrictEqual({ father: ScaleLevel.PROBABLE, mother: ScaleLevel.VERY_PROBABLE }));

test('tells a rise and a fall, with both parents in one step', () => {
  const rises = levelChangesBetween(papers, match, CREATED_AT);
  const [step, ...others] = levelSteps(rises);
  expect(others).toStrictEqual([]);
  expect(step).toStrictEqual({
    after: ScaleLevel.VERY_PROBABLE,
    before: ScaleLevel.PROBABLE,
    childId: 'child',
    createdAt: CREATED_AT,
    parentIds: ['father', 'mother'],
  });
  const moves = [rises, levelChangesBetween(match, papers, CREATED_AT)].map((changes) =>
    levelSteps(changes).map((each) => levelMove(each)),
  );
  expect(moves).toStrictEqual([[LevelMove.UP], [LevelMove.DOWN]]);
});

test('tells nothing of a new link, or of another way to confirm one', () => {
  expect(levelChangesBetween({}, papers, CREATED_AT)).toStrictEqual([]);
  const told = levelsWith({ child: { parentageProof: Proof.FAMILY } });
  const proven = levelsWith({ child: { parentageProof: Proof.DOCUMENT } });
  expect(levelChangesBetween(told, proven, CREATED_AT)).toStrictEqual([]);
});
