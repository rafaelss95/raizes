import type { SplitName } from '#source/client/family/names';
import { personOf } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { splitName } from '#source/client/family/names';
import { ancestorDepths } from '#source/client/family/relatives';
import { greatest } from '#source/domain/extremes';

const LONGEST_GIVEN_NAME = 11;
export const nameTimes = [
  { from: 0.12, spot: 0, until: 0.38 },
  { from: 0.23, spot: 1, until: 0.49 },
  { from: 0.42, spot: 0, until: 0.7 },
  { from: 0.53, spot: 1, until: 0.82 },
  { from: 0.62, spot: 2, until: 0.86 },
  { from: 0.74, spot: 3, until: Infinity },
  { from: 0.9, spot: 2, until: Infinity },
] as const;

export function filmNames(rootId: string): ReadonlyArray<FilmName> {
  const depths = [...ancestorDepths(rootId)].filter(([id]) => personOf(id).isPlaceholder !== true);
  const depthGroups = groupedBy(depths, ([, depth]) => depth);
  const deepest = Math.max(0, greatest(depths.map(([, depth]) => depth)));
  const last = nameTimes.length - 1;
  const chosen = new Map<string, number>();
  for (const timeIndex of [...nameTimes.keys()].toReversed()) {
    const wanted = Math.round((1 - timeIndex / last) * deepest);
    const free = (depthGroups.get(wanted) ?? []).filter(([id]) => !chosen.has(id));
    const [id] = free[Math.floor(Math.random() * free.length)] ?? [];
    if (id != null) {
      chosen.set(id, timeIndex);
    }
  }
  return [...chosen].map(([id, timeIndex]) => ({ name: shownName(id), timeIndex })).toReversed();
}

function shownName(id: string): SplitName {
  const { givenName, surname } = splitName(personOf(id));
  const words = givenName.split(' ');
  const [first = givenName] = words;
  const rest = surname.length > 0 ? surname : words.slice(1).join(' ');
  const isShort = surname.length > 0 && givenName.length <= LONGEST_GIVEN_NAME;
  return { givenName: isShort ? givenName : first, surname: rest };
}

export type FilmName = { name: SplitName; timeIndex: number };
