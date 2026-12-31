import { expect, test } from 'vitest';
import type { FamilyDocument, FamilyUpdate, Hypothesis } from '#source/client/family/family-types';
import { SubjectKind } from '#source/client/family/family-types';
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
  ownerIds: ['child'],
  passages: [],
  people: [],
  sheets: [],
  thumbnail: '',
  title: '',
  year: '',
};
const sharedDocument = { ...livingDocument, id: 'shared', ownerIds: [], people: ['child'] };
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
  const file = titleOf({
    detail: 'Ana Clara',
    subject: { id: 'grandfather', kind: SubjectKind.PERSON },
    title: OPEN_TITLE,
  });
  expect(JSON.parse(file)).toStrictEqual([
    {
      createdAt: CREATED_AT,
      documentId: null,
      id: 'news',
      people: ['grandfather'],
      title: OPEN_TITLE,
    },
  ]);
});

test('leaves out a title about someone alive or outside the tree', () => {
  const closedUpdates = [
    { title: 'Novo documento de Ana Clara' },
    { title: 'Novo documento de Zacarias' },
    { subject: { id: 'child', kind: SubjectKind.PERSON } },
    { subject: { id: livingDocument.id, kind: SubjectKind.DOCUMENT } },
    { subject: { id: sharedDocument.id, kind: SubjectKind.DOCUMENT } },
    { subject: { id: livingHypothesis.id, kind: SubjectKind.HYPOTHESIS } },
  ];
  for (const update of closedUpdates) {
    expect(JSON.parse(titleOf(update))).toMatchObject([{ id: 'news', title: null }]);
  }
});

test('writes an empty list for a family without news', () => {
  expect(treeNewsFile(sampleFamily)).toBe('[]');
});
