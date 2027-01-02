import { isViewer } from '#source/client/app/viewer';
import { birthOrigin } from '#source/client/family/birth-origin';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { familySide } from '#source/client/family/family-side';
import { family, personOf } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { firstName } from '#source/client/family/names';
import { DocumentState, TraitKind, traitValues } from '#source/client/family/person-traits';
import { ancestorDepths } from '#source/client/family/relatives';
import { tradesByPerson } from '#source/client/scenes/family-dots/dot-trades';
import {
  centuriesTitle,
  dotTexts,
  everyoneTitle,
  lastNote,
  lastTitle,
  sidesNote,
  tradeNames,
} from '#source/client/texts/family-dots-texts';
import { stateNames } from '#source/client/texts/map-texts';
import { traitText } from '#source/client/texts/trait-texts';

const CENTURY_PATTERN = /^\d+$/u;
const LARGEST_PLACE_COUNT = 7;
const sideNames = new Map<string, string>([
  [FamilySide.FATHER, dotTexts.fatherSide],
  [FamilySide.MOTHER, dotTexts.motherSide],
]);
export const dotChapters = rememberedByPerson((id): ReadonlyArray<DotChapter> => {
  const ids = orderedIds(id);
  const name = isViewer(id) ? null : firstName(id);
  const ancestorCount = ancestorDepths(id).size - 1;
  const centuries = centuryGroups(ids);
  const known = centuries.filter(({ isUnknown }) => !isUnknown);
  return [
    chapterOf(everyoneTitle(ids.length), dotTexts.everyone, [wholeGroup(ids)]),
    chapterOf(dotTexts.sides, sidesNote(name), sideGroups(ids, id)),
    chapterOf(
      centuriesTitle(known.at(0)?.key ?? '', known.at(-1)?.key ?? ''),
      dotTexts.centuriesNote,
      centuries,
    ),
    chapterOf(dotTexts.places, dotTexts.placesNote, placeGroups(ids)),
    chapterOf(dotTexts.trades, dotTexts.tradesNote, tradeGroups(ids)),
    chapterOf(dotTexts.papers, dotTexts.papersNote, paperGroups(ids)),
    chapterOf(lastTitle(name), lastNote(ancestorCount), [wholeGroup(ids)]),
  ].filter(({ groups }) => groups.some(({ isUnknown }) => !isUnknown));
});

function centuryGroups(ids: ReadonlyArray<string>): ReadonlyArray<DotGroup> {
  const groups = groupsBy(ids, {
    keyOf: (id) => traitValues(TraitKind.ERAS, id).find((value) => isCentury(value)) ?? null,
    nameOf: (key) => traitText(TraitKind.ERAS, key, {}),
    unknownName: dotTexts.withoutCentury,
  });
  return inOrder(groups, (one, other) => one.key.localeCompare(other.key));
}

function chapterOf(title: string, note: string, groups: ReadonlyArray<DotGroup>): DotChapter {
  return { groups, note, title };
}

function groupsBy(ids: ReadonlyArray<string>, grouping: Grouping): ReadonlyArray<DotGroup> {
  const groups = new Map<string, string[]>();
  const unknownIds: string[] = [];
  for (const id of ids) {
    const key = grouping.keyOf(id);
    const group = key == null ? unknownIds : (groups.get(key) ?? []);
    group.push(id);
    if (key != null) {
      groups.set(key, group);
    }
  }
  const known = [...groups].map(([key, members]) => ({
    ids: members,
    isUnknown: false,
    key,
    name: grouping.nameOf(key),
  }));
  const unknown = { ids: unknownIds, isUnknown: true, key: '', name: grouping.unknownName };
  return unknownIds.length === 0 ? known : [...known, unknown];
}

function inOrder(groups: ReadonlyArray<DotGroup>, order: GroupOrder): ReadonlyArray<DotGroup> {
  return groups.toSorted(
    (one, other) => Number(one.isUnknown) - Number(other.isUnknown) || order(one, other),
  );
}

function isCentury(value: string): boolean {
  return CENTURY_PATTERN.test(value);
}

function largestFirst(groups: ReadonlyArray<DotGroup>): ReadonlyArray<DotGroup> {
  return inOrder(groups, (one, other) => other.ids.length - one.ids.length);
}

function orderedIds(centerId: string): ReadonlyArray<string> {
  const depths = ancestorDepths(centerId);
  const rankOf = (id: string): number => depths.get(id) ?? Number.MAX_SAFE_INTEGER;
  const sideRank = (id: string): number =>
    [...sideNames.keys(), null].indexOf(familySide(id, centerId));
  return family()
    .people.map(({ id }) => ({ id, rank: rankOf(id), side: sideRank(id) }))
    .toSorted((one, other) => one.rank - other.rank || one.side - other.side)
    .map(({ id }) => id);
}

function paperGroups(ids: ReadonlyArray<string>): ReadonlyArray<DotGroup> {
  return groupsBy(ids, {
    keyOf: (id) =>
      traitValues(TraitKind.DOCUMENTS, id).includes(DocumentState.WITH) ? DocumentState.WITH : null,
    nameOf: () => dotTexts.withPaper,
    unknownName: dotTexts.withoutPaper,
  });
}

function placeGroups(ids: ReadonlyArray<string>): ReadonlyArray<DotGroup> {
  const groups = largestFirst(
    groupsBy(ids, {
      keyOf: (id) => {
        const origin = birthOrigin(personOf(id));
        return origin == null ? null : (origin.state ?? origin.country);
      },
      nameOf: (key) => stateNames.get(key) ?? key,
      unknownName: dotTexts.withoutPlace,
    }),
  );
  const known = groups.filter(({ isUnknown }) => !isUnknown);
  const unknown = groups.filter(({ isUnknown }) => isUnknown);
  const rest = known.slice(LARGEST_PLACE_COUNT).flatMap(({ ids: members }) => members);
  const others = { ids: rest, isUnknown: false, key: 'others', name: dotTexts.otherPlaces };
  return [known.slice(0, LARGEST_PLACE_COUNT), rest.length === 0 ? [] : others, unknown].flat();
}

function sideGroups(ids: ReadonlyArray<string>, centerId: string): ReadonlyArray<DotGroup> {
  return groupsBy(ids, {
    keyOf: (id) => familySide(id, centerId) ?? dotTexts.otherKin,
    nameOf: (key) => sideNames.get(key) ?? dotTexts.otherKin,
    unknownName: '',
  });
}

function tradeGroups(ids: ReadonlyArray<string>): ReadonlyArray<DotGroup> {
  const trades = tradesByPerson();
  return largestFirst(
    groupsBy(ids, {
      keyOf: (id) => trades.get(id) ?? null,
      nameOf: (key) => tradeNames.get(key) ?? key,
      unknownName: dotTexts.withoutTrade,
    }),
  );
}

function wholeGroup(ids: ReadonlyArray<string>): DotGroup {
  return { ids, isUnknown: false, key: '', name: '' };
}

export type DotChapter = { groups: ReadonlyArray<DotGroup>; note: string; title: string };

export type DotGroup = {
  ids: ReadonlyArray<string>;
  isUnknown: boolean;
  key: string;
  name: string;
};

type GroupOrder = (one: DotGroup, other: DotGroup) => number;

type Grouping = {
  keyOf: (id: string) => string | null;
  nameOf: (key: string) => string;
  unknownName: string;
};
