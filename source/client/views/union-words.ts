import { hasUnionEnded } from '#source/client/family/family-side';
import { personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { areFormerSpouses, byGender } from '#source/client/family/relatives';
import { viewCopy } from '#source/client/texts/view-texts';

export function partnerNote(id: string, partnerId: string): string {
  const name = firstName(id);
  if (isCompanion(id, partnerId)) {
    return viewCopy.withCompanion(name);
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
  const word = byGender(id, viewCopy.married);
  return hasUnionEnded(id, partnerId) ? viewCopy.wasMarriedTo(word) : viewCopy.marriedTo(word);
}

function isCompanion(id: string, partnerId: string): boolean {
  return (
    !areFormerSpouses(id, partnerId) &&
    (personOf(id).partner === partnerId || personOf(partnerId).partner === id)
  );
}
