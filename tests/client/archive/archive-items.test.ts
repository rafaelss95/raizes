import { beforeEach, expect, test } from 'vitest';
import type { Family, FamilyDocument } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { archiveItems, archiveSections } from '#source/client/archive/archive-items';
import { setFamily } from '#source/client/family/family-store';
import { groupTexts, PaperGroup } from '#source/client/texts/archive-texts';
import { sampleDocument, sampleIndexRecord, sceneFamily } from '#tests/support/scene-family';

const BAPTISM = 'Batismo';
const MARRIAGE = 'Casamento';
const PROBATE = 'Inventário';
const WILL = 'Testamento';

function documentOf(id: string, changes: Partial<FamilyDocument>): FamilyDocument {
  return { ...sampleDocument, address: `https://example.test/${id}`, id, ...changes };
}

function outline(changes: Partial<Family>): ReadonlyArray<SectionOutline> {
  setFamily({ ...sceneFamily, ...changes });
  return archiveSections(archiveItems()).map(({ items, title }) => ({
    entries: items.map(({ documents, main }) =>
      documents.length === 0 ? [main.id] : documents.map(({ id }) => id),
    ),
    title,
  }));
}

beforeEach(() => {
  setViewer(null);
  viewState.rootId = 'child';
});

test('keeps the pages of one document together and the kinds that go together', () => {
  const pages = { kind: PROBATE, year: '1919' };
  const documents = [
    documentOf('page-b', { ...pages, title: 'Inventário de Gil, imagem 3, parte b' }),
    documentOf('page-c', { ...pages, title: 'Inventário de Gil, imagem 4' }),
    documentOf('clue', { ...pages, isClue: true, title: 'Inventário de Gil, imagem 5' }),
    documentOf('will', { kind: WILL, title: 'Testamento de Gil', year: '1902' }),
    documentOf('late', { kind: BAPTISM, title: 'Batismo de Gil', year: '1901' }),
    documentOf('first', { kind: BAPTISM, ownerIds: [], title: 'Batismo de Eva', year: '1890' }),
  ];
  expect(outline({ documents })).toStrictEqual([
    { entries: [['first'], ['late']], title: groupTexts[PaperGroup.BAPTISMS] },
    {
      entries: [['will'], ['page-b', 'page-c'], ['clue']],
      title: groupTexts[PaperGroup.INHERITANCES],
    },
  ]);
});

test('puts a record without a picture among the documents of its kind', () => {
  const documents = [documentOf('late', { kind: MARRIAGE, year: '1940' }), sampleDocument];
  const indexRecords = [{ ...sampleIndexRecord, kind: MARRIAGE }];
  expect(outline({ documents, indexRecords })).toStrictEqual([
    { entries: [['record'], ['late']], title: groupTexts[PaperGroup.MARRIAGES] },
    { entries: [['book']], title: groupTexts[PaperGroup.OTHERS] },
  ]);
});

test('has no section for a family without documents', () => {
  expect(outline({ documents: [] })).toStrictEqual([]);
});

type SectionOutline = { entries: ReadonlyArray<ReadonlyArray<string>>; title: string };
