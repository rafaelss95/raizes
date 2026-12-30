import type { Family, UpdateSubject } from '#source/client/family/family-types';
import { SubjectKind } from '#source/client/family/family-types';
import { livingPeople, privateTextCheck, strangerCheck } from '#source/client/guest/private-texts';

export function treeNewsFile(family: Family): string {
  const isPrivate = privateTextCheck(family);
  const namesStranger = strangerCheck(family);
  const livingIds = new Set(livingPeople(family.people).map(({ id }) => id));
  const documentPeople = new Map(
    family.documents.map(({ id, ownerIds, people }) => [id, [ownerIds, people].flat()]),
  );
  const hypothesisPeople = new Map(
    family.hypotheses.map(({ id, personIds = [] }) => [id, personIds]),
  );
  const peopleOf = (subject: UpdateSubject | undefined): ReadonlyArray<string> => {
    switch (subject?.kind) {
      case SubjectKind.DOCUMENT:
        return documentPeople.get(subject.id) ?? [];
      case SubjectKind.HYPOTHESIS:
        return hypothesisPeople.get(subject.id) ?? [];
      case SubjectKind.PERSON:
        return [subject.id];
      case undefined:
        return [];
    }
  };
  const news = (family.updates ?? []).map(({ authorId, createdAt, id, subject, title }) => {
    const isAboutLiving = peopleOf(subject).some((aboutId) => livingIds.has(aboutId));
    const isOpen = !isAboutLiving && !isPrivate(title) && !namesStranger(title);
    return { authorId, createdAt, id, title: isOpen ? title : null };
  });
  return JSON.stringify(news);
}
