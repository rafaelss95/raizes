import { expect, test } from 'vitest';
import type { GlossaryUse } from '#source/client/glossary/glossary-uses';
import { setFamily } from '#source/client/family/family-store';
import { lockedDocument } from '#source/client/family/locked-document';
import { glossarySteps, glossaryUses } from '#source/client/glossary/glossary-uses';
import { glossaryFamily } from '#tests/support/glossary-family';

function useOf(id: string): GlossaryUse | undefined {
  return glossaryUses().find(({ entry }) => entry.id === id);
}

test('lists only the words of the family, with where each one is', () => {
  setFamily(glossaryFamily());
  expect(glossaryUses().map(({ entry }) => entry.id)).toStrictEqual([
    'alferes',
    'dito',
    'inventariante',
    'ordenancas',
    'suplicante',
  ]);
  const use = useOf('alferes');
  expect(use?.documents.map(({ document, written }) => [document.id, written])).toStrictEqual([
    ['older', 'alferes'],
    ['book', 'Alf.s'],
  ]);
  expect(use?.people.map(({ id }) => id)).toStrictEqual(['grandfather']);
});

test('tells the spellings that only the old paper has', () => {
  setFamily(glossaryFamily());
  const spellings = ['alferes', 'inventariante', 'suplicante'].map((id) => useOf(id)?.spellings);
  expect(spellings).toStrictEqual([['alf.s'], [], ['supplicante']]);
});

test('counts nothing from a document that is closed', () => {
  const family = glossaryFamily();
  setFamily({ ...family, documents: family.documents.map((each) => lockedDocument(each)) });
  expect(glossaryUses().map(({ entry }) => entry.id)).toStrictEqual(['alferes', 'ordenancas']);
  expect(useOf('alferes')?.documents).toStrictEqual([]);
});

test('finds the same words when they were looked for before the window opens', () => {
  setFamily(glossaryFamily());
  const unprepared = glossaryUses();
  setFamily(glossaryFamily());
  for (const step of glossarySteps()) {
    step();
  }
  expect(glossaryUses()).toStrictEqual(unprepared);
});

test('looks for the words again when the texts of a document change', () => {
  const family = glossaryFamily();
  setFamily(family);
  glossaryUses();
  const documents = family.documents.map(({ todayText: _todayText, ...document }) => ({
    ...document,
    passages: [],
  }));
  setFamily({ ...family, documents });
  expect(useOf('suplicante')).toBeUndefined();
});
