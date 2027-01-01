import { hasUnionEnded } from '#source/client/family/family-side';
import { firstName } from '#source/client/family/names';
import {
  areCompanions,
  areFormerSpouses,
  byGender,
  partnerIds,
} from '#source/client/family/relatives';
import { capitalized } from '#source/client/texts/joined-text';
import { viewCopy } from '#source/client/texts/view-texts';

export function partnerNote(id: string, partnerId: string): string {
  const name = firstName(id);
  if (isCompanion(id, partnerId)) {
    return viewCopy.withCompanion(name);
  }
  if (!partnerIds(id).includes(partnerId)) {
    return viewCopy.hadChildrenWith(name);
  }
  const word = byGender(partnerId, viewCopy.married);
  return areFormerSpouses(id, partnerId)
    ? viewCopy.withFormerSpouse(word, name)
    : viewCopy.withSpouse(word, name);
}

export function unionText(id: string, partnerId: string): string {
  if (isCompanion(id, partnerId)) {
    return byGender(id, viewCopy.companionOf);
  }
  if (!partnerIds(id).includes(partnerId)) {
    return capitalized(viewCopy.hadChildrenWith(''));
  }
  const word = byGender(id, viewCopy.married);
  return hasUnionEnded(id, partnerId) ? viewCopy.wasMarriedTo(word) : viewCopy.marriedTo(word);
}

function isCompanion(id: string, partnerId: string): boolean {
  return !areFormerSpouses(id, partnerId) && areCompanions(id, partnerId);
}
