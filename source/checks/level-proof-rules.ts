import type { CitedPerson } from '#source/client/family/document-record';
import type { Family, FamilyDocument, Person } from '#source/client/family/family-types';
import type { StoredPerson } from '#source/family-file/stored-family';
import { DocumentRole } from '#source/client/family/document-record';
import { Evidence, FamilySide } from '#source/client/family/family-types';
import { isWeakLevel, LinkLevel, writtenParentLevel } from '#source/client/family/link-level';
import { laterKinds } from '#source/client/texts/archive-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { MatchClue, storedFamilyOrNull } from '#source/family-file/stored-family';

const ADDRESS_PATTERN = /^https?:\/\//u;
const CLUES_WITH_KINSHIP = 2;
const CLUES_WITHOUT_KINSHIP = 3;
const PERSON_MARK = '{person:';
const kinshipClues = new Set([MatchClue.SIBLING, MatchClue.SPOUSE, MatchClue.TESTIMONY]);
const parentRoles = {
  [FamilySide.FATHER]: DocumentRole.FATHER,
  [FamilySide.MOTHER]: DocumentRole.MOTHER,
} satisfies Record<FamilySide, DocumentRole>;

export function levelProofProblems(text: string, family: Family): ReadonlyArray<string> {
  const people = new Map(family.people.map((person) => [person.id, person]));
  const documents = new Map(family.documents.map((document) => [document.id, document]));
  return (storedFamilyOrNull(text)?.people ?? []).flatMap((stored, index) => {
    const person = people.get(stored.id);
    return person == null
      ? []
      : problemsOf(person, stored, documents).map(
          (problem) => `Person ${index + 1} of the family data has ${problem}`,
        );
  });
}

function areParentAndChild(
  child: CitedPerson,
  parent: CitedPerson,
  parentRole: DocumentRole,
): boolean {
  return (
    (parent.role === parentRole && parent.of === child.id) ||
    (child.role === DocumentRole.CHILD && child.of === parent.id)
  );
}

function citesBoth(
  documents: ReadonlyArray<FamilyDocument>,
  { parentId, person }: WrittenLink,
): boolean {
  const cited = new Set(documents.flatMap(({ ownerIds, people }) => [ownerIds, people].flat()));
  return cited.has(person.id) && cited.has(parentId);
}

function hasEnoughClues({ matchClues = [] }: StoredPerson): boolean {
  const clues = new Set(matchClues);
  const isKin = [...clues].some((clue) => kinshipClues.has(clue));
  return clues.size >= (isKin ? CLUES_WITH_KINSHIP : CLUES_WITHOUT_KINSHIP);
}

function hasStrangeSource({ documents, sources, stored }: WrittenLink): boolean {
  const known = new Set([...documents.keys(), stored.sources ?? []].flat());
  return sources.some((source) => !known.has(source) && !ADDRESS_PATTERN.test(source));
}

function isDocumented(link: WrittenLink): boolean {
  const { documents, sources } = link;
  if (sources.length === 0) {
    return [...documents.values()].some((document) => namesParent(document, link));
  }
  const papers = sources.flatMap((source) => documents.get(source) ?? []);
  const isProven =
    sources.some((source) => ADDRESS_PATTERN.test(source)) || citesBoth(papers, link);
  return isProven && papers.every((document) => isOfItsTime(document));
}

function isMatch({ parentId, person }: WrittenLink): boolean {
  const { parentageEvidence, strongerParent } = person;
  const evidence = strongerParent?.id === parentId ? strongerParent.evidence : parentageEvidence;
  return evidence === Evidence.MATCH;
}

function isOfItsTime({ kind }: FamilyDocument): boolean {
  return !laterKinds.has(kind);
}

function isToldByFamily({ stored }: WrittenLink): boolean {
  return (stored.sources ?? []).some((source) => source.includes(PERSON_MARK));
}

function linkProblem(link: WrittenLink): string | null {
  const { key, parentId, person } = link;
  if (hasStrangeSource(link)) {
    return `a source of the ${key} that does not exist`;
  }
  switch (writtenParentLevel(person, parentId)) {
    case LinkLevel.DOCUMENT:
      return isDocumented(link)
        ? null
        : `a confirmed ${key} without the document that names the ${key}`;
    case LinkLevel.FAMILY:
      return isToldByFamily(link) ? null : `a ${key} confirmed by the family without who told it`;
    case LinkLevel.PROBABLE:
      return null;
    case LinkLevel.VERY_PROBABLE:
      return veryProbableProblem(link);
  }
}

function namesParent(document: FamilyDocument, { key, parentId, person }: WrittenLink): boolean {
  const cited = (document.record?.people ?? []).filter(({ match }) => match?.isProbable !== true);
  const children = cited.filter(({ match }) => match?.personId === person.id);
  const parents = cited.filter(({ match }) => match?.personId === parentId);
  const isNamed = children.some((child) =>
    parents.some((parent) => areParentAndChild(child, parent, parentRoles[key])),
  );
  return isNamed && document.isClue !== true && isOfItsTime(document);
}

function problemsOf(
  person: Person,
  stored: StoredPerson,
  documents: WrittenLink['documents'],
): ReadonlyArray<string> {
  const sourcesOf = new Map(
    (stored.parentSources ?? []).map(({ id, sources }) => [id, sources] as const),
  );
  const links = Object.values(FamilySide).flatMap((key): ReadonlyArray<WrittenLink> => {
    const parentId = person[key];
    return parentId == null
      ? []
      : [{ documents, key, parentId, person, sources: sourcesOf.get(parentId) ?? [], stored }];
  });
  const isWeak = links.some(({ parentId }) => isWeakLevel(writtenParentLevel(person, parentId)));
  const isOpen = person.notes.some(
    (note) => confidenceTexts.isAboutParents(note) && confidenceTexts.tellsWhatIsMissing(note),
  );
  return [
    links.flatMap((link) => linkProblem(link) ?? []),
    isWeak && !isOpen ? ['weak parents without what is missing'] : [],
  ].flat();
}

function veryProbableProblem(link: WrittenLink): string | null {
  const { key, sources, stored } = link;
  if (isMatch(link)) {
    return hasEnoughClues(stored) ? null : `a very probable ${key} without enough clues that match`;
  }
  return sources.length > 0
    ? null
    : `a very probable ${key} without the copy that names the ${key}`;
}

type WrittenLink = {
  documents: ReadonlyMap<string, FamilyDocument>;
  key: FamilySide;
  parentId: string;
  person: Person;
  sources: ReadonlyArray<string>;
  stored: StoredPerson;
};
