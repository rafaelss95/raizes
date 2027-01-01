import type { Family, UpdateSubject } from '#source/client/family/family-types';
import { SubjectKind } from '#source/client/family/family-types';

export function documentOfUpdate(subject: UpdateSubject | undefined): string | null {
  switch (subject?.kind) {
    case SubjectKind.DOCUMENT:
      return subject.id;
    case SubjectKind.HYPOTHESIS:
    case SubjectKind.LEVELS:
    case SubjectKind.PERSON:
    case undefined:
      return null;
  }
}

export function updatePeople({
  documents,
  hypotheses,
  levelChanges = [],
}: Family): PeopleOfSubject {
  const documentPeople = new Map(
    documents.map(({ id, ownerIds, people }) => [id, [...new Set([ownerIds, people].flat())]]),
  );
  const hypothesisPeople = new Map(hypotheses.map(({ id, personIds = [] }) => [id, personIds]));
  return (subject) => {
    switch (subject?.kind) {
      case SubjectKind.DOCUMENT:
        return documentPeople.get(subject.id) ?? [];
      case SubjectKind.HYPOTHESIS:
        return hypothesisPeople.get(subject.id) ?? [];
      case SubjectKind.LEVELS:
        return [
          ...new Set(
            levelChanges.flatMap(({ childId, createdAt }) =>
              createdAt === subject.id ? [childId] : [],
            ),
          ),
        ];
      case SubjectKind.PERSON:
        return [subject.id];
      case undefined:
        return [];
    }
  };
}

type PeopleOfSubject = (subject: UpdateSubject | undefined) => ReadonlyArray<string>;
