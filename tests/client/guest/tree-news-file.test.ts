import { expect, test } from 'vitest';
import type { FamilyDocument, FamilyUpdate, Hypothesis } from '#source/client/family/family-types';
import { treeNewsFile } from '#source/client/guest/tree-news-file';
import { sampleFamily } from '#tests/support/sample-family';

const CREATED_AT = '2026-12-01T10:00:00Z';
const OPEN_TITLE = 'Novo documento de Gil Lago Filho';
const PLAIN_TITLE = 'Novo documento';
const livingDocument: FamilyDocument = {
  address: '',
  id: 'record',
  kind: '',
  location: '',
  modernText: '',
  passages: [],
  people: [],
  personId: 'child',
  sheets: [],
  thumbnail: '',
  title: '',
  year: '',
};
const sharedDocument = { ...livingDocument, id: 'shared', people: ['child'], personId: '' };
const livingHypothesis: Hypothesis = {
  badge: '',
  bodyHtml: '',
  branch: '',
  id: 'guess',
  isClue: false,
  personIds: ['child'],
  title: '',
};

function titleOf(update: Partial<FamilyUpdate>): string {
  const updates = [{ createdAt: CREATED_AT, id: 'news', title: PLAIN_TITLE, ...update }];
  return treeNewsFile({
    ...sampleFamily,
    documents: [livingDocument, sharedDocument],
    hypotheses: [livingHypothesis],
    updates,
  });
}

test('keeps a title that says nothing about the living', () => {
  const file = titleOf({ detail: 'Ana Clara', personId: 'grandfather', title: OPEN_TITLE });
  expect(JSON.parse(file)).toStrictEqual([
    { createdAt: CREATED_AT, id: 'news', title: OPEN_TITLE },
  ]);
});

test('leaves out a title about someone alive or outside the tree', () => {
  const closedUpdates = [
    { title: 'Novo documento de Ana Clara' },
    { title: 'Novo documento de Zacarias' },
    { personId: 'child' },
    { documentId: livingDocument.id },
    { documentId: sharedDocument.id },
    { hypothesisId: livingHypothesis.id },
  ];
  for (const update of closedUpdates) {
    expect(titleOf(update)).toBe(
      JSON.stringify([{ createdAt: CREATED_AT, id: 'news', title: null }]),
    );
  }
});

test('writes an empty list for a family without news', () => {
  expect(treeNewsFile(sampleFamily)).toBe('[]');
});
