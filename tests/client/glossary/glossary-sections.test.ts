import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { glossarySections, matchingUses } from '#source/client/glossary/glossary-sections';
import { glossaryUses } from '#source/client/glossary/glossary-uses';
import { glossaryFamily } from '#tests/support/glossary-family';

beforeEach(() => setFamily(glossaryFamily()));

test('groups the words by their first letter', () => {
  const sections = glossarySections(glossaryUses());
  expect(sections.map(({ initial }) => initial)).toStrictEqual(['A', 'D', 'I', 'O', 'S']);
});

test('finds a word without its accents', () => {
  const found = matchingUses(glossaryUses(), ' Ordenancas ');
  expect(found.map(({ entry }) => entry.id)).toStrictEqual(['ordenancas']);
});
