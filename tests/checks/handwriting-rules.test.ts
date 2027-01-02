import { expect, test } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import type { Handwriting } from '#source/client/family/portrait';
import { handwritingProblems } from '#source/checks/handwriting-rules';
import { writtenFamily } from '#tests/support/written-family';

const PLACE = 'The handwriting of person 2 of the family data';
const complete: Handwriting = {
  documentId: 'book',
  inks: ['documents/doc-1-ink-1.webp'],
  strip: 'documents/doc-1-strip-1.webp',
};

function familyWith(handwriting: Handwriting, changes: Partial<Person> = {}): Family {
  const family = writtenFamily([]);
  const people = family.people.map((person) =>
    person.id === 'father' ? { ...person, handwriting, isDeceased: true, ...changes } : person,
  );
  const documents = family.documents.map((document) => ({
    ...document,
    passages: document.passages.map((passage) => ({
      ...passage,
      lines: passage.lines.map((line) => ({
        ...line,
        names: [{ end: 2, personId: 'father', start: 1 }],
      })),
    })),
  }));
  return { ...family, documents, people };
}

function problemsOf(
  handwriting: Handwriting,
  changes: Partial<Person> = {},
): ReadonlyArray<string> {
  return handwritingProblems(
    ['documents/doc-1-ink-1.webp', 'documents/doc-1-strip-1.webp', 'documents/doc-9-strip-1.webp'],
    familyWith(handwriting, changes),
  );
}

test('accepts the handwriting of a deceased person in a document that names them', () =>
  expect(problemsOf(complete)).toStrictEqual([]));

test('refuses pictures that are missing or of another document', () => {
  expect(problemsOf({ ...complete, inks: [] })).toStrictEqual([`${PLACE} has no picture`]);
  expect(problemsOf({ ...complete, inks: ['documents/doc-1-ink-2.webp'] })).toStrictEqual([
    `${PLACE} has no picture`,
  ]);
  expect(problemsOf({ ...complete, strip: 'documents/doc-9-strip-1.webp' })).toStrictEqual([
    `${PLACE} has a picture of another document`,
  ]);
});

test('refuses a living person and a document that does not name the person', () => {
  expect(problemsOf(complete, { isDeceased: false })).toStrictEqual([
    `${PLACE} is of a living person`,
  ]);
  expect(problemsOf({ ...complete, documentId: 'none' })).toStrictEqual([
    `${PLACE} is of an unknown document`,
  ]);
  const unnamed = { ...familyWith(complete), documents: writtenFamily().documents };
  expect(
    handwritingProblems(['documents/doc-1-ink-1.webp', 'documents/doc-1-strip-1.webp'], unnamed),
  ).toStrictEqual([`${PLACE} is of a document that does not name the person`]);
});
