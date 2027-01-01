import { expect, test } from 'vitest';
import type { PersonValues, TreeChange } from '#source/client/tree-changes/change-types';
import type { HistoryRow } from '#source/client/tree-changes/history-rows';
import { TextPart } from '#source/client/family/document-text';
import { Proof, Sex } from '#source/client/family/family-types';
import { proofNames, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { factNames } from '#source/client/texts/tree-news-texts';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { ChangeKind, FactField, Relation } from '#source/client/tree-changes/change-types';
import { editLines, historyRows } from '#source/client/tree-changes/history-rows';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';
import { addition, editOf, entryOf } from '#tests/support/tree-entries';

const hypothesis: TreeChange = {
  hypothesisId: 'doubt',
  kind: ChangeKind.HYPOTHESIS,
  title: 'Who was the mother',
};
const unlink: TreeChange = {
  kind: ChangeKind.LINK,
  personId: 'child',
  reason: '',
  relativeIds: ['father'],
};
const correction: TreeChange = {
  base: 'Old text',
  documentId: 'book',
  kind: ChangeKind.TEXT,
  part: TextPart.SUMMARY,
  text: 'New text',
  title: 'Sample book',
};
const withDocument: TreeChange = { document: sampleDocument, kind: ChangeKind.DOCUMENT };

function rowsOf(change: TreeChange, personId: string | null = null): ReadonlyArray<HistoryRow> {
  return historyRows(sceneFamily, [entryOf(1, change)], personId);
}

function labelsOf(change: TreeChange): ReadonlyArray<string> {
  return rowsOf(change).flatMap(({ lines }) => lines.map(({ label }) => label));
}

function editedTexts(values: PersonValues): ReadonlyArray<readonly [string, string]> {
  const lines = editLines(sceneFamily, editOf('child', { facts: {} }, values));
  return lines.map(({ after, label }) => [label, after]);
}

test('tells each kind of change in its own lines', () => {
  expect(labelsOf(addition(Relation.CHILD))).toStrictEqual([]);
  expect(labelsOf(withDocument)).toStrictEqual([sampleDocument.title]);
  expect(labelsOf(correction)).toStrictEqual([correction.title]);
  expect(labelsOf(unlink)).toContain(unlinkTexts.unlinkedFrom);
  expect(labelsOf(unlink)).not.toContain(unlinkTexts.reasonOf);
  expect(rowsOf(hypothesis).flatMap(({ lines }) => lines)).toStrictEqual([
    { after: '', before: hypothesis.title, label: '' },
  ]);
});

test.each([
  { change: addition(Relation.CHILD, { relativeId: 'father' }), personId: 'father', rowCount: 1 },
  { change: withDocument, personId: 'grandfather', rowCount: 1 },
  { change: unlink, personId: 'father', rowCount: 1 },
  { change: correction, personId: 'father', rowCount: 0 },
  { change: hypothesis, personId: 'father', rowCount: 0 },
])('finds the changes of one person in $change.kind', ({ change, personId, rowCount }) => {
  expect(rowsOf(change, personId)).toHaveLength(rowCount);
});

test('tells the values that were edited', () => {
  const values = { facts: {}, isDeceased: true, parentageProof: Proof.BOOK, sex: Sex.FEMALE };
  expect(editedTexts(values)).toStrictEqual([
    [treeChangesTexts.sex, treeChangesTexts.sexes[Sex.FEMALE]],
    [factNames[FactField.DEATH], treeChangesTexts.dead],
    [treeChangesTexts.parentage, proofNames[Proof.BOOK]],
  ]);
  expect(editedTexts({ facts: {}, parentageProof: null, sex: null })).toStrictEqual([
    [treeChangesTexts.sex, ''],
    [treeChangesTexts.parentage, ''],
  ]);
});

test('has no lines for a person who left the tree', () => {
  const edit = editOf('stranger', { facts: {} }, { facts: {}, name: 'Ana' });
  expect(editLines(sceneFamily, edit)).toStrictEqual([]);
});
