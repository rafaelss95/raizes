import { partnerKinWord } from '#source/client/family/kinship';
import { capitalized } from '#source/client/texts/joined-text';
import { panelCopy } from '#source/client/texts/panel-texts';

export function partnerGroups(
  personId: string,
  partners: ReadonlyArray<string>,
): ReadonlyArray<PartnerGroup> {
  const groups = Map.groupBy(partners, (partner) => partnerKinWord(personId, partner));
  return [...groups].map(([word, ids]) => ({
    ids,
    label: ids.length > 1 ? panelCopy.severalPartners(capitalized(word)) : capitalized(word),
  }));
}

type PartnerGroup = { ids: ReadonlyArray<string>; label: string };
