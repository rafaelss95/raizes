import type {
  Discovery,
  Family,
  FamilyDocument,
  RecordRemark,
} from '#source/client/family/family-types';
import type { TextCheck } from '#source/client/guest/private-texts';
import { EARLIEST_PRIVATE_GENERATION, strangerCheck } from '#source/client/guest/private-texts';

export function openDiscoveries(
  family: Family,
  documents: ReadonlyArray<FamilyDocument>,
  isPrivate: TextCheck,
): OpenDiscoveries {
  const { discoveries = [], people, recordRemarks = [] } = family;
  const namesStranger = strangerCheck(family);
  const openIds = new Set(documents.map(({ id }) => id));
  const deceased = people.filter(({ isDeceased }) => isDeceased === true);
  const owners = new Map(family.documents.map(({ id, ownerIds }) => [id, ownerIds]));
  const generations = new Map(deceased.map(({ generation, id }) => [id, generation]));
  const areTextsOpen = (
    personIds: ReadonlyArray<string>,
    texts: ReadonlyArray<string>,
  ): boolean => {
    const isAncient =
      personIds.length > 0 &&
      personIds.every((id) => (generations.get(id) ?? 0) > EARLIEST_PRIVATE_GENERATION);
    return !texts.some((part) => isPrivate(part) || (!isAncient && namesStranger(part)));
  };
  const isOpen = (discovery: Discovery): boolean => {
    const { account = '', label, personIds, text, title, warning = '' } = discovery;
    return (
      personIds.every((id) => generations.has(id)) &&
      areTextsOpen(personIds, [account, label, text, title, warning])
    );
  };
  return {
    discoveries: discoveries.flatMap((discovery) => {
      const documentIds = discovery.documentIds.filter((id) => openIds.has(id));
      return isOpen(discovery) ? [{ ...discovery, documentIds }] : [];
    }),
    recordRemarks: recordRemarks.filter(({ subjectId, text = '', warning = '' }) =>
      areTextsOpen(owners.get(subjectId) ?? [subjectId], [text, warning]),
    ),
  };
}

type OpenDiscoveries = {
  discoveries: ReadonlyArray<Discovery>;
  recordRemarks: ReadonlyArray<RecordRemark>;
};
