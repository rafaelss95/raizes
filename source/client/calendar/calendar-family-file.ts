import type { Family } from '#source/client/family/family-types';

export function calendarFamilyFile(family: Family): string {
  return JSON.stringify({
    ...family,
    discoveries: [],
    documents: [],
    hypotheses: [],
    indexRecords: [],
    mapAreas: {},
    people: family.people.map((person) => ({
      ...person,
      details: [],
      links: [],
      mentions: [],
      notes: [],
      sources: [],
    })),
    recordRemarks: [],
    updates: [],
  } satisfies Family);
}
