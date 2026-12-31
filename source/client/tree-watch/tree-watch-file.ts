import type { Family, FamilyDocument, Person } from '#source/client/family/family-types';
import { treeWatchWords } from '#source/client/texts/tree-watch-texts';

export function treeWatchFile(family: Family): string {
  const watched: Family = {
    ...family,
    branches: [],
    discoveries: [],
    documents: family.documents.flatMap((document) => watchedDocument(document)),
    hypotheses: [],
    mapAreas: {},
    mapReferences: [],
    meetings: [],
    people: family.people.map((person) => watchedPerson(person)),
    places: {},
    recordRemarks: [],
    sourceGroups: [],
    sourceLinks: [],
    updates: [],
  };
  return JSON.stringify(watched);
}

function watchedDocument(document: FamilyDocument): ReadonlyArray<FamilyDocument> {
  const { id, isClue, kind, modernText, ownerIds, title, year } = document;
  return isClue === true || treeWatchWords.factOfDocument(kind) == null
    ? []
    : [
        {
          address: '',
          id,
          kind,
          location: '',
          modernText,
          ownerIds,
          passages: [],
          people: [],
          sheets: [],
          thumbnail: '',
          title,
          year,
        },
      ];
}

function watchedPerson({
  mentions: _mentions,
  origin: _origin,
  places: _places,
  researchIds: _researchIds,
  sources: _sources,
  ...person
}: Person): Person {
  return { ...person, links: [] };
}
