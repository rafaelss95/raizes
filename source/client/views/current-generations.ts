import type { GenerationName } from '#source/client/texts/view-texts';
import { viewState } from '#source/client/app/view-state';
import { groupedBy } from '#source/client/family/grouped';
import { directRelatives } from '#source/client/views/generation-groups';
import { visibleLevels } from '#source/client/views/generation-levels';
import { generationName } from '#source/client/views/generation-name';

export function currentGenerations(): GenerationList {
  const direct = directRelatives(viewState.rootId);
  const idsByLevel = groupedBy([...visibleLevels()], ([, level]) => level);
  const generations = [...idsByLevel]
    .map(([level, people]) => {
      const ids = people.map(([id]) => id);
      const hasDirect = ids.some((id) => direct.has(id));
      return { ids, level, name: generationName(level, hasDirect) };
    })
    .toSorted((one, other) => other.level - one.level);
  return { direct, generations };
}

export type Generation = { ids: ReadonlyArray<string>; level: number; name: GenerationName };

export type GenerationList = {
  direct: ReadonlySet<string>;
  generations: ReadonlyArray<Generation>;
};
