import { expect, test } from 'vitest';
import { familyOrNull } from '#source/client/family/family-file';
import { textWithNames, unknownTokens } from '#source/client/family/person-tokens';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleFamily } from '#tests/support/sample-family';

const people = sampleFamily.people.map((person) =>
  person.id === 'child' ? { ...person, name: 'Gil "Lago"' } : person,
);

test('writes the name of a person where the data has the identifier', () => {
  const text = JSON.stringify({ ...sampleFamily, updateText: '{person:child}' });
  const name = sampleFamily.people.find(({ id }) => id === 'child')?.name;
  expect(familyOrNull(text)?.updateText).toBe(name);
});

test('keeps the text a valid file when the name has quotes', () => {
  expect(textWithNames('["{person:child}"]', { documents: [], people })).toBe(
    String.raw`["Gil \"Lago\""]`,
  );
});

test('finds the identifiers that belong to nobody', () => {
  expect(unknownTokens(sampleFamily)).toStrictEqual([]);
  expect(unknownTokens({ ...sampleFamily, updateText: '{person:nobody}' })).toStrictEqual([
    '{person:nobody}',
  ]);
});

test('writes the title and the year of a document', () => {
  const documents = [sampleRecord(), sampleRecord({ id: 'list', title: 'List of 1901' })];
  const text = '{document:baptism}; {document:list}; {document:nowhere}';
  expect(textWithNames(text, { documents, people })).toBe(
    'Baptism of Ana, 1901; List of 1901; {document:nowhere}',
  );
});
