import type { Family } from '#source/client/family/family-types';
import { livingPeople, privateTextCheck, strangerCheck } from '#source/client/guest/private-texts';

export function treeNewsFile(family: Family): string {
  const isPrivate = privateTextCheck(family);
  const namesStranger = strangerCheck(family);
  const livingIds = new Set(livingPeople(family.people).map(({ id }) => id));
  const documentPeople = new Map(
    family.documents.map(({ id, partnerId, people, personId }) => [
      id,
      [partnerId, personId, people].flat(),
    ]),
  );
  const hypothesisPeople = new Map(
    family.hypotheses.map(({ id, personIds = [] }) => [id, personIds]),
  );
  const news = (family.updates ?? []).map(
    ({ authorId, createdAt, documentId, hypothesisId, id, personId, title }) => {
      const people = [
        personId,
        documentPeople.get(documentId ?? '') ?? [],
        hypothesisPeople.get(hypothesisId ?? '') ?? [],
      ].flat();
      const isAboutLiving = people.some((aboutId) => aboutId != null && livingIds.has(aboutId));
      const isOpen = !isAboutLiving && !isPrivate(title) && !namesStranger(title);
      return { authorId, createdAt, id, title: isOpen ? title : null };
    },
  );
  return JSON.stringify(news);
}
