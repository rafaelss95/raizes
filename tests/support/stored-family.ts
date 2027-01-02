import type { StoredFamily, StoredPerson } from '#source/family-file/stored-family';
import { Proof } from '#source/client/family/family-types';

export function storedFamilyWith(changes: Partial<StoredFamily>): StoredFamily {
  return {
    branches: [],
    documents: [],
    hypotheses: [],
    indexRecords: [],
    mapAreas: {},
    mapReferences: [],
    meetings: [],
    people: [storedPerson('start')],
    places: {},
    startPersonId: 'start',
    surnames: [],
    ...changes,
  };
}

export function storedPerson(id: string, changes: Partial<StoredPerson> = {}): StoredPerson {
  return { id, links: [], name: id, notes: [], proof: Proof.FAMILY, relationships: [], ...changes };
}
