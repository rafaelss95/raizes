import type { FieldLook } from '#source/client/controls/filter-panel';
import type { ListedOption } from '#source/client/controls/multiselect-markup';
import { family } from '#source/client/family/family-store';
import { traitCounts, TraitKind, UnknownTrait } from '#source/client/family/person-traits';
import { traitLabels, traitText } from '#source/client/texts/trait-texts';

const collator = new Intl.Collator('pt-BR', { numeric: true });
const searchedKinds = new Set<TraitKind>([TraitKind.PLACES, TraitKind.SURNAMES]);
const unknownTraits = new Set<string>(Object.values(UnknownTrait));

export function traitLook(kind: TraitKind): FieldLook {
  return {
    hasSearch: searchedKinds.has(kind),
    label: traitLabels[kind],
    options: traitOptions(kind),
  };
}

function traitOptions(kind: TraitKind): ReadonlyArray<ListedOption> {
  const { places } = family();
  return [...traitCounts(kind)]
    .map(([value, count]) => ({ count, text: traitText(kind, value, places), value }))
    .toSorted(
      (one, other) =>
        Number(unknownTraits.has(one.value)) - Number(unknownTraits.has(other.value)) ||
        collator.compare(one.text, other.text),
    );
}
