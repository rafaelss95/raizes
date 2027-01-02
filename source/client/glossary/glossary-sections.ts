import type { GlossaryUse } from '#source/client/glossary/glossary-uses';
import { groupedBy } from '#source/client/family/grouped';
import { normalizedText } from '#source/client/family/names';

export function glossarySections(uses: ReadonlyArray<GlossaryUse>): ReadonlyArray<GlossarySection> {
  return [...groupedBy(uses, ({ entry }) => entry.id.charAt(0))].map(([initial, listed]) => ({
    initial: initial.toUpperCase(),
    uses: listed,
  }));
}

export function matchingUses(
  uses: ReadonlyArray<GlossaryUse>,
  searchText: string,
): ReadonlyArray<GlossaryUse> {
  const searched = normalizedText(searchText.trim());
  return uses.filter(({ entry: { forms, word } }) =>
    [word, ...forms].some((form) => normalizedText(form).includes(searched)),
  );
}

type GlossarySection = { initial: string; uses: ReadonlyArray<GlossaryUse> };
