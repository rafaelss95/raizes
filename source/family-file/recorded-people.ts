import type { CitedPerson } from '#source/client/family/document-record';
import type { Godparent } from '#source/client/family/family-types';
import type { Citation } from '#source/family-file/citations';
import type { StoredDocument, StoredPerson } from '#source/family-file/stored-family';
import { DocumentFactKind, DocumentRole } from '#source/client/family/document-record';
import { Proof } from '#source/client/family/family-types';
import { maritalStatusText, recordedFactsTexts } from '#source/client/texts/recorded-facts-texts';
import { isCertain } from '#source/family-file/citations';

const parentRoles: ReadonlySet<DocumentRole> = new Set([DocumentRole.FATHER, DocumentRole.MOTHER]);
const godparentRoles: ReadonlySet<DocumentRole> = new Set([
  DocumentRole.GODFATHER,
  DocumentRole.GODMOTHER,
]);

export function citedPeople({
  isClue = false,
  people,
  record,
}: StoredDocument): ReadonlyArray<string> {
  const certain = (record?.people ?? []).flatMap(({ match }) =>
    isClue || match == null || match.isProbable === true ? [] : [match.personId],
  );
  return [...new Set([people, certain].flat())];
}

export function recordedRelatives(
  person: StoredPerson,
  citations: ReadonlyArray<Citation>,
): Partial<StoredPerson> {
  const godchildren = person.godchildren ?? recordedGodchildren(citations);
  const godparents = person.godparents ?? recordedGodparents(citations);
  const parentageProof = recordedParentage(person, citations);
  return {
    ...(godchildren.length > 0 && { godchildren }),
    ...(godparents.length > 0 && { godparents }),
    ...(parentageProof != null && { parentageProof }),
  };
}

function recordedGodchildren(citations: ReadonlyArray<Citation>): ReadonlyArray<Godparent> {
  return citations.flatMap(({ cited, record }) => {
    const godchild = record.people.find(({ id }) => id === cited.of);
    if (!godparentRoles.has(cited.role) || godchild == null || godchild.match != null) {
      return [];
    }
    const note = recordedFactsTexts.parents(
      record.people.flatMap(({ name, of, role }) =>
        of === godchild.id && parentRoles.has(role) ? [name] : [],
      ),
      record.facts.find(({ kind }) => kind === DocumentFactKind.BAPTISM)?.date ?? null,
    );
    return [namedPerson(godchild, note, cited.match?.isProbable)];
  });
}

function recordedGodparents(citations: ReadonlyArray<Citation>): ReadonlyArray<Godparent> {
  for (const { cited, record } of citations) {
    const godparents = record.people.filter(
      ({ of, role }) => godparentRoles.has(role) && of === cited.id,
    );
    if (godparents.length > 0) {
      return godparents.map((godparent) => namedPerson(godparent, statusNote(godparent)));
    }
  }
  return [];
}

function recordedParentage(
  { father, mother, parentageProof, proof }: StoredPerson,
  citations: ReadonlyArray<Citation>,
): Proof | null {
  if (parentageProof != null || proof !== Proof.FAMILY || father == null || mother == null) {
    return null;
  }
  const isWritten = citations
    .filter((citation) => isCertain(citation))
    .some((citation) => {
      const parentIds = new Set(parentsIn(citation).map(({ match }) => certainId(match)));
      return parentIds.has(father) && parentIds.has(mother);
    });
  return isWritten ? Proof.DOCUMENT : null;
}

function certainId(match: CitedPerson['match']): string | null {
  return match == null || match.isProbable === true ? null : match.personId;
}

function namedPerson({ match, name }: CitedPerson, note: string, isDoubtful = false): Godparent {
  const isProbable = isDoubtful || match?.isProbable === true;
  return {
    ...(match == null ? { name } : { personId: match.personId }),
    ...(isProbable && { isProbable }),
    ...(match == null && note.length > 0 && { note }),
  };
}

function parentsIn({ cited, record }: Citation): ReadonlyArray<CitedPerson> {
  return record.people.filter(({ of, role }) => of === cited.id && parentRoles.has(role));
}

function statusNote({ maritalStatus, role }: CitedPerson): string {
  return maritalStatus == null
    ? ''
    : maritalStatusText(maritalStatus, role === DocumentRole.GODMOTHER);
}
