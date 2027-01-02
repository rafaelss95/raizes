import type { Family, Person } from '#source/client/family/family-types';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

export const ancestorIds = ['father', 'mother', 'grandfather', 'grandmother'] as const;

export function changedPerson(family: Family, id: string, changes: Partial<Person>): Family {
  return {
    ...family,
    people: family.people.flatMap((person) => [
      person.id === id ? { ...person, ...changes } : person,
    ]),
  };
}

export function writtenFamily(
  ids: ReadonlyArray<string> = ancestorIds,
  changes: Partial<Family> = {},
): Family {
  const { people } = sceneFamily;
  return {
    ...sceneFamily,
    documents: [
      { ...sampleDocument, sheets: numberedSheets(), thumbnail: 'documents/doc-1-thumb.webp' },
    ],
    people: people.map((person) => (ids.includes(person.id) ? written(person) : person)),
    ...changes,
  };
}

function numberedSheets(): (typeof sampleDocument)['sheets'] {
  return sampleDocument.sheets.flatMap((sheet, index) => [
    { ...sheet, file: `documents/doc-${String(index + 1)}.webp` },
  ]);
}

function written(person: Person): Person {
  return {
    ...person,
    handwriting: {
      documentId: 'book',
      inks: [`documents/doc-1-ink-${person.id}.webp`],
      sentence: `The priest wrote ${person.id}.`,
      strip: `documents/doc-1-strip-${person.id}.webp`,
    },
    isDeceased: true,
  };
}
