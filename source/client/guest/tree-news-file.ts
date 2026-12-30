import type { Family } from '#source/client/family/family-types';
import { livingPeople, privateTextCheck, strangerCheck } from '#source/client/guest/private-texts';

export function treeNewsFile(family: Family): string {
  const isPrivate = privateTextCheck(family);
  const namesStranger = strangerCheck(family);
  const livingIds = new Set(livingPeople(family.people).map(({ id }) => id));
  const documentPeople = new Map(
    family.documents.map(({ id, partnerId, personId }) => [id, [partnerId, personId]]),
  );
  const news = (family.updates ?? []).map(
    ({ authorId, createdAt, documentId, id, personId, title }) => {
      const people = [personId, ...(documentPeople.get(documentId ?? '') ?? [])];
      const isAboutLiving = people.some((aboutId) => aboutId != null && livingIds.has(aboutId));
      const isOpen = !isAboutLiving && !isPrivate(title) && !namesStranger(title);
      return { authorId, createdAt, id, title: isOpen ? title : null };
    },
  );
  return JSON.stringify(news);
}
