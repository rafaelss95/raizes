import type { Family } from '#source/client/family/family-types';
import { documentOfUpdate, updatePeople } from '#source/client/family/update-people';
import { livingPeople, privateTextCheck, strangerCheck } from '#source/client/guest/private-texts';

export function treeNewsFile(family: Family): string {
  const isPrivate = privateTextCheck(family);
  const namesStranger = strangerCheck(family);
  const livingIds = new Set(livingPeople(family.people).map(({ id }) => id));
  const peopleOf = updatePeople(family);
  const news = (family.updates ?? []).map(({ authorId, createdAt, id, subject, title }) => {
    const people = peopleOf(subject);
    const isAboutLiving = people.some((aboutId) => livingIds.has(aboutId));
    const isOpen = !isAboutLiving && !isPrivate(title) && !namesStranger(title);
    return {
      authorId,
      createdAt,
      documentId: documentOfUpdate(subject),
      id,
      people,
      title: isOpen ? title : null,
    };
  });
  return JSON.stringify(news);
}
