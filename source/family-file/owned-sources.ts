import type { FactSources } from '#source/client/family/family-types';
import type { StoredDocument, StoredPerson } from '#source/family-file/stored-family';
import { LifeFact } from '#source/client/family/family-types';
import { momentIn, yearOf } from '#source/client/family/written-moment';
import { PaperGroup, paperGroupOf } from '#source/client/texts/archive-texts';

const YEAR_PATTERN = /\d{4}/u;
const factGroups = [
  [LifeFact.BAPTISM, PaperGroup.BAPTISMS],
  [LifeFact.BIRTH, PaperGroup.BIRTHS],
  [LifeFact.DEATH, PaperGroup.DEATHS],
  [LifeFact.MARRIAGE, PaperGroup.MARRIAGES],
] as const;

export function withOwnedSources(
  person: StoredPerson,
  documents: ReadonlyArray<StoredDocument>,
): StoredPerson {
  const { factSources = {} } = person;
  const found: FactSources = Object.fromEntries(
    factGroups.flatMap(([fact, group]) => {
      const moment = momentIn(person[fact]);
      const ids = documents.flatMap(({ id, isClue = false, kind, year }) =>
        !isClue && moment != null && paperGroupOf(kind) === group && isIn(year, yearOf(moment))
          ? [id]
          : [],
      );
      return ids.length === 0 || factSources[fact] != null ? [] : [[fact, ids]];
    }),
  );
  return Object.keys(found).length === 0
    ? person
    : { ...person, factSources: { ...factSources, ...found } };
}

function isIn(written: string, year: number): boolean {
  return YEAR_PATTERN.exec(written)?.at(0) === String(year);
}
