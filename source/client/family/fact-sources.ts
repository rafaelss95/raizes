import type { FactSources } from '#source/client/family/family-types';
import { LifeFact } from '#source/client/family/family-types';

const facts = Object.values(LifeFact);

export function mappedSources(
  sources: FactSources,
  change: (sources: ReadonlyArray<string>, fact: LifeFact) => ReadonlyArray<string>,
): FactSources {
  const mapped: Partial<Record<LifeFact, ReadonlyArray<string>>> = {};
  for (const fact of facts) {
    const changed = change(sources[fact] ?? [], fact);
    if (changed.length > 0) {
      mapped[fact] = changed;
    }
  }
  return mapped;
}
