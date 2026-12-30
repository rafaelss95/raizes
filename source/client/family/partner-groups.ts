import { partnerKinWord } from '#source/client/family/kinship';
import { panelCopy } from '#source/client/texts/panel-texts';

export function partnerGroups(
  personId: string,
  partners: ReadonlyArray<string>,
): ReadonlyArray<PartnerGroup> {
  const groups = Map.groupBy(partners, (partner) => partnerKinWord(personId, partner));
  return [...groups].map(([word, ids]) => ({
    ids,
    label: ids.length > 1 ? panelCopy.severalPartners(word) : word,
  }));
}

type PartnerGroup = { ids: ReadonlyArray<string>; label: string };
