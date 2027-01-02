import type { Trade } from '#source/client/texts/family-dots-texts';
import { rememberedByFamily } from '#source/client/family/family-memory';
import { family } from '#source/client/family/family-store';
import { occupationsOf } from '#source/client/stories/story-facts';
import { tradeIn } from '#source/client/texts/family-dots-texts';

export const tradesByPerson = rememberedByFamily((): ReadonlyMap<string, Trade> => {
  const { documents, people } = family();
  const written = documents.flatMap(({ record }) =>
    (record?.people ?? []).flatMap(({ match, occupation }) =>
      match == null || occupation == null ? [] : [{ id: match.personId, text: occupation }],
    ),
  );
  const told = people.flatMap((person) =>
    occupationsOf(person).map(({ name }) => ({ id: person.id, text: name })),
  );
  const trades = new Map<string, Trade>();
  for (const { id, text } of [told, written].flat()) {
    const trade = tradeIn(text);
    if (trade != null && !trades.has(id)) {
      trades.set(id, trade);
    }
  }
  return trades;
});
