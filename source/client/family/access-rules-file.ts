import type { Family } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { scopeOf } from '#source/client/family/person-scope';
import { reservedIdsOf } from '#source/client/family/reserved-documents';
import { documentOfUpdate, updatePeople } from '#source/client/family/update-people';
import { openDocumentIds } from '#source/client/guest/open-documents';
import { documentFileOf } from '#source/infrastructure/document-file';

const FIRST_SLASH_PATTERN = /^\//u;

export function accessRulesFile(family: Family): string {
  setFamily(family);
  const { documents, hypotheses, people, updates = [] } = family;
  const peopleOf = updatePeople(family);
  const openIds = openDocumentIds(family);
  const reservedIds = reservedIdsOf(family);
  const aliases = people.flatMap(({ id, researchIds = [] }) =>
    researchIds.map((researchId): readonly [string, ReadonlyArray<string>] => [researchId, [id]]),
  );
  const clues = hypotheses.map(({ id, personIds = [] }) => [id, personIds] as const);
  return JSON.stringify({
    branchesByPerson: Object.fromEntries(people.map(({ id }) => [id, scopeOf(id)])),
    documents: documents.map(({ id, ownerIds, people: cited, sheets, thumbnail }) => ({
      files: [thumbnail, ...sheets.map(({ file }) => file)].flatMap(
        (file) => documentFileOf(`/${file.replace(FIRST_SLASH_PATTERN, '')}`) ?? [],
      ),
      id,
      isOpenToGuests: openIds.has(id),
      isReserved: reservedIds.has(id),
      ownerIds,
      people: [...new Set([ownerIds, cited].flat())],
    })),
    peopleBySubject: Object.fromEntries([aliases, clues].flat()),
    updates: updates.map((update) => ({
      documentId: documentOfUpdate(update.subject),
      people: peopleOf(update.subject),
      update,
    })),
  });
}
