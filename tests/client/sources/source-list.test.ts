import { beforeEach, expect, test } from 'vitest';
import type { Family, FamilyDocument } from '#source/client/family/family-types';
import type { Source } from '#source/client/sources/source-list';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { SourceKind, sourceSections } from '#source/client/sources/source-list';
import { kindTitle, sourcesTexts } from '#source/client/texts/sources-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const BAPTISM = 'Batismo';
const PROBATE = 'Inventário';

function documentOf(id: string, changes: Partial<FamilyDocument>): FamilyDocument {
  return { ...sampleDocument, address: `https://example.test/${id}`, id, ...changes };
}

function entryOf(source: Source): ReadonlyArray<string> {
  switch (source.kind) {
    case SourceKind.DOCUMENTS:
      return [source.documents, source.links].flat().map(({ id }) => id);
    case SourceKind.LINK:
      return [source.link.id];
    case SourceKind.REFERENCE:
      return [source.group, source.item.text];
  }
}

function linkOf(id: string, address: string, title: string): Family['sourceLinks'][number] {
  return { address, id, site: 'Site', title };
}

function outline(changes: Partial<Family>): ReadonlyArray<SectionOutline> {
  setFamily({ ...sceneFamily, ...changes });
  return sourceSections().map(({ sources, title }) => ({
    entries: sources.map((source) => entryOf(source)),
    title,
  }));
}

beforeEach(() => {
  setViewer(null);
  viewState.rootId = 'child';
});

test('keeps the pages of one source together and the rest apart', () => {
  const pages = { kind: PROBATE, year: '1919' };
  const documents = [
    documentOf('page-b', { ...pages, title: 'Inventário de Gil, imagem 3, parte b' }),
    documentOf('page-c', { ...pages, title: 'Inventário de Gil, imagem 4' }),
    documentOf('clue', { ...pages, isClue: true, title: 'Inventário de Gil, imagem 5' }),
    documentOf('other-year', { ...pages, title: 'Inventário de Gil, folha 2v', year: '1902' }),
    documentOf('late', { kind: BAPTISM, title: 'Batismo de Gil', year: '1901' }),
    documentOf('early', { kind: BAPTISM, title: 'Batismo de Gil', year: '1901' }),
    documentOf('first', { kind: BAPTISM, personId: '', title: 'Batismo de Eva', year: '1890' }),
  ];
  expect(outline({ documents })).toStrictEqual([
    { entries: [['first'], ['late'], ['early']], title: kindTitle(BAPTISM) },
    { entries: [['other-year'], ['page-b', 'page-c'], ['clue']], title: kindTitle(PROBATE) },
  ]);
});

test('puts a link with the document of the same address and its continuation', () => {
  const documents = [
    documentOf('one', { address: 'https://www.example.test/one', kind: 'Letter' }),
    documentOf('two', { address: 'https://example.test/search', kind: 'Letter' }),
    documentOf('three', { address: 'https://example.test/search', kind: 'Letter' }),
  ];
  const sourceLinks = [
    linkOf('same', 'https://example.test/one', 'Letter of Gil · page 1'),
    linkOf('next', 'https://example.test/one-more', 'Letter of Gil · page 2'),
    linkOf('shared', 'https://example.test/search', 'Search page'),
    linkOf('alone', 'https://example.test/alone', 'Another letter'),
  ];
  expect(outline({ documents, sourceLinks })).toStrictEqual([
    { entries: [['one', 'same', 'next'], ['two'], ['three']], title: 'Letter' },
    { entries: [['shared'], ['alone']], title: sourcesTexts.links },
  ]);
});

test('lists what has no picture after the documents', () => {
  const sourceGroups = [
    { items: [{ detail: '1901', text: 'Book' }, { text: 'Note' }], title: 'Papers' },
    { items: [{ text: 'Story' }], title: 'Voices' },
  ];
  expect(outline({ documents: [], sourceGroups })).toStrictEqual([
    {
      entries: [
        ['Papers', 'Book'],
        ['Papers', 'Note'],
        ['Voices', 'Story'],
      ],
      title: sourcesTexts.withoutPicture,
    },
  ]);
});

test('has no section for a family without sources', () => {
  expect(outline({ documents: [], sourceGroups: [], sourceLinks: [] })).toStrictEqual([]);
});

type SectionOutline = { entries: ReadonlyArray<ReadonlyArray<string>>; title: string };
