import type { CitedPerson } from '#source/client/family/document-record';
import type { RecordedFamily } from '#source/family-file/recorded-family';
import type { StoredDocument, StoredFamily } from '#source/family-file/stored-family';
import { DocumentRole } from '#source/client/family/document-record';
import { Sex } from '#source/client/family/family-types';
import { recordedFamily } from '#source/family-file/recorded-family';
import { citedPerson, recordedDocument } from '#tests/support/recorded-document';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const deceased = { isDeceased: true };
const householdPeople = [
  storedPerson('head', { ...deceased, birth: '05/06/1770', name: 'Abel Lago', sex: Sex.MALE }),
  storedPerson('wife', { ...deceased, name: 'Alba Vale', sex: Sex.FEMALE }),
  storedPerson('heir', {
    ...deceased,
    father: 'head',
    mother: 'wife',
    name: 'Bruno Lago',
    sex: Sex.MALE,
  }),
];

export function householdHead(id = '1', personId = 'head'): CitedPerson {
  return citedPerson(id, { match: { personId }, name: 'Abel', role: DocumentRole.HEAD });
}

export function householdList(
  year: string,
  people: ReadonlyArray<CitedPerson>,
  changes: Partial<StoredDocument> = {},
): StoredDocument {
  return recordedDocument(people, { id: `list-${year}`, title: 'List of Porto', year, ...changes });
}

export function householdOf(
  documents: ReadonlyArray<StoredDocument>,
  changes: Partial<StoredFamily> = {},
): RecordedFamily {
  return recordedFamily(
    storedFamilyWith({
      documents,
      people: householdPeople,
      places: { porto: { name: 'Porto', position: [0, 0] } },
      ...changes,
    }),
  );
}

export function householdWife(id = '2', of = '1'): CitedPerson {
  return citedPerson(id, {
    match: { personId: 'wife' },
    name: 'Alba',
    of,
    role: DocumentRole.SPOUSE,
  });
}
