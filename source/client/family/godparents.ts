import type { Godparent, Person } from '#source/client/family/family-types';
import { family, findPerson } from '#source/client/family/family-store';

export function godchildrenOf({ godchildren = [], id }: Person): ReadonlyArray<Godparent> {
  const inTree = family().people.flatMap(({ godparents = [], id: personId }) =>
    godparents.flatMap((godparent): ReadonlyArray<Godparent> => {
      const { isProbable = false } = godparent;
      return godparent.personId === id ? [{ personId, ...(isProbable && { isProbable }) }] : [];
    }),
  );
  return [inTree, godchildren].flat();
}

export function godparentName({ name, personId }: Godparent): string {
  return name ?? findPerson(personId)?.name ?? '';
}
