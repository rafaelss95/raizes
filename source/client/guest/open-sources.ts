import type { SourcePage } from '#source/client/family/document-record';
import type {
  Family,
  FamilyDocument,
  Godparent,
  IndexRecord,
  Person,
} from '#source/client/family/family-types';
import type { TextCheck } from '#source/client/guest/private-texts';
import { mappedSources } from '#source/client/family/fact-sources';

export function openFactSources(
  { factSources }: Person,
  documents: ReadonlyArray<FamilyDocument>,
  isOpenAddress: AddressCheck,
): Partial<Person> {
  if (factSources == null) {
    return {};
  }
  const openIds = new Set(documents.map(({ id }) => id));
  return {
    factSources: mappedSources(factSources, (sources) =>
      sources.filter(
        (source) => openIds.has(source) || (URL.canParse(source) && isOpenAddress(source)),
      ),
    ),
  };
}

export function openFiliations(
  { father = '', filiations, mother = '' }: Person,
  documents: ReadonlyArray<FamilyDocument>,
  livingIds: ReadonlySet<string>,
): Partial<Person> {
  if (filiations == null || livingIds.has(father) || livingIds.has(mother)) {
    return {};
  }
  const openIds = new Set(documents.map(({ id }) => id));
  return {
    filiations: filiations.map(({ documentId = '', paper, told }) => ({
      paper,
      told,
      ...(openIds.has(documentId) && { documentId }),
    })),
  };
}

export function openGodparents(
  { godchildren = [], godparents = [] }: Person,
  livingIds: ReadonlySet<string>,
  isPrivate: TextCheck,
): Partial<Person> {
  const isOpen = ({ name, note, personId }: Godparent): boolean =>
    !livingIds.has(personId ?? '') && ![name, note].some((text) => text != null && isPrivate(text));
  const openGodchildren = godchildren.filter((godchild) => isOpen(godchild));
  const shown = godparents.filter((godparent) => isOpen(godparent));
  return {
    ...(openGodchildren.length > 0 && { godchildren: openGodchildren }),
    ...(shown.length > 0 && { godparents: shown }),
  };
}

export function openPages(
  { sourcePages = [] }: Family,
  people: ReadonlyArray<Person>,
  isOpenAddress: AddressCheck,
): ReadonlyArray<SourcePage> {
  const used = new Set(
    people.flatMap(({ mentions = [], sources = [] }) =>
      [sources, mentions.map(({ title }) => title)].flat(),
    ),
  );
  return sourcePages.filter(({ address, text }) => used.has(text) && isOpenAddress(address));
}

export function openRecords(
  records: ReadonlyArray<IndexRecord>,
  livingIds: ReadonlySet<string>,
  isOpenAddress: AddressCheck,
): ReadonlyArray<IndexRecord> {
  return records.filter(
    ({ address, ownerIds }) => isOpenAddress(address) && !ownerIds.some((id) => livingIds.has(id)),
  );
}

type AddressCheck = (address: string) => boolean;
