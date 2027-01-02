import type { Family, Person } from '#source/client/family/family-types';
import { isOpenToFamily, reservedAccess } from '#source/client/family/document-access';
import { lockedDocument } from '#source/client/family/locked-document';
import { withoutReadingTexts } from '#source/client/family/reading-texts';
import { livingPeople } from '#source/client/guest/private-texts';

export function reservedIdsOf({ documents, people }: Family): ReadonlySet<string> {
  const livingIds = new Set(livingPeople(people).map(({ id }) => id));
  return new Set(
    documents.flatMap(({ access, id, ownerIds }) => {
      const isOfLiving = ownerIds.some((ownerId) => livingIds.has(ownerId));
      const shown = access ?? reservedAccess(isOfLiving);
      return isOpenToFamily({ access: shown }) ? [] : [id];
    }),
  );
}

export function memberFamily(family: Family): Family {
  const reservedIds = reservedIdsOf(family);
  const { documents, indexRecords, people } = family;
  const addresses = new Set(
    documents.flatMap(({ address, id, sheetAddresses = [] }) =>
      reservedIds.has(id) ? [address, ...sheetAddresses] : [],
    ),
  );
  return {
    ...family,
    documents: documents.map((document) =>
      reservedIds.has(document.id) ? lockedDocument(document) : withoutReadingTexts(document),
    ),
    indexRecords: indexRecords.filter(({ address }) => !addresses.has(address)),
    inquiries: [],
    people: people.map((person) => withoutLinks(person, addresses)),
    searches: [],
    updates: [],
  };
}

function withoutLinks(person: Person, addresses: ReadonlySet<string>): Person {
  const links = person.links.filter(({ address }) => !addresses.has(address));
  return { ...person, links };
}
