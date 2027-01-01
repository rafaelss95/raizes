import type { FieldLook, FilterField } from '#source/client/controls/filter-panel';
import type { ListedOption } from '#source/client/controls/multiselect-markup';
import type { PeopleFilter } from '#source/client/people/people-filter';
import { hasChosenStart } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { traitLook } from '#source/client/controls/trait-options';
import { family, isGuest } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { compareKinGroups, kinGroupOf, kinGroupValue } from '#source/client/family/kin-groups';
import { refreshNewPeople } from '#source/client/family/new-people';
import { firmestFirst } from '#source/client/family/path-level';
import { TraitKind } from '#source/client/family/person-traits';
import {
  everyone,
  listedPeople,
  MissingPart,
  peopleMatching,
} from '#source/client/people/people-filter';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { kinGroupText } from '#source/client/texts/kin-group-texts';
import { missingTexts, peopleTexts } from '#source/client/texts/people-texts';

const missingParts = Object.values(MissingPart);

export function peopleFields(
  current: () => PeopleFilter,
  change: (changes: Partial<PeopleFilter>) => void,
): ReadonlyArray<FilterField> {
  const fieldOf = (key: keyof PeopleFilter, look: FieldLook): FilterField => ({
    ...look,
    choose: (choices): void => {
      refreshNewPeople();
      change({ [key]: choices });
    },
    chosen: () => current()[key],
    name: `people-${key}`,
  });
  if (current().news == null) {
    refreshNewPeople();
  }
  const news = traitLook(TraitKind.NEWS);
  const branches = family().branches.map(({ id, name }) => ({ text: name, value: id }));
  return [
    fieldOf('branches', simpleLook(peopleTexts.branches, counted('branches', branches))),
    fieldOf('eras', traitLook(TraitKind.ERAS)),
    fieldOf('lives', traitLook(TraitKind.LIVES)),
    fieldOf('news', { ...news, options: isGuest() ? [] : news.options }),
    fieldOf('places', traitLook(TraitKind.PLACES)),
    fieldOf('surnames', traitLook(TraitKind.SURNAMES)),
    fieldOf(
      'levels',
      simpleLook(
        peopleTexts.levels,
        countedTexts('levels', firmestFirst, confidenceTexts.shortLevels),
      ),
    ),
    fieldOf('kin', { hasSearch: true, label: peopleTexts.kin, options: kinOptions() }),
    fieldOf('ids', { hasSearch: true, label: peopleTexts.names, options: nameOptions() }),
    fieldOf(
      'missing',
      simpleLook(
        peopleTexts.missing,
        isGuest() ? [] : countedTexts('missing', missingParts, missingTexts),
      ),
    ),
  ];
}

function counted(
  key: keyof PeopleFilter,
  options: ReadonlyArray<ListedOption>,
): ReadonlyArray<ListedOption> {
  return options.map((option) => ({
    ...option,
    count: peopleMatching({ ...everyone, [key]: [option.value] }).length,
  }));
}

function countedTexts<T extends string>(
  key: keyof PeopleFilter,
  kinds: ReadonlyArray<T>,
  texts: Readonly<Record<T, string>>,
): ReadonlyArray<ListedOption> {
  const options = kinds.map((value) => ({ text: texts[value], value }));
  return counted(key, options);
}

function kinOptions(): ReadonlyArray<ListedOption> {
  if (!hasChosenStart()) {
    return [];
  }
  const { rootId } = viewState;
  const groups = listedPeople().map(({ id }) => kinGroupOf(rootId, id));
  return [...groupedBy(groups.toSorted(compareKinGroups), kinGroupValue)].flatMap(
    ([value, [group, ...others]]) =>
      group == null
        ? []
        : [{ count: others.length + 1, text: kinGroupText(group, isViewer(rootId)), value }],
  );
}

function nameOptions(): ReadonlyArray<ListedOption> {
  return listedPeople().map(({ id, name, searchNames = [] }) => ({
    otherNames: searchNames,
    text: name,
    value: id,
  }));
}

function simpleLook(label: string, options: ReadonlyArray<ListedOption>): FieldLook {
  return { hasSearch: false, label, options };
}
