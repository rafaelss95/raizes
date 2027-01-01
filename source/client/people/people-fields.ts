import type { FieldLook, FilterField } from '#source/client/controls/filter-panel';
import type { ListedOption } from '#source/client/controls/multiselect-markup';
import type { PeopleFilter } from '#source/client/people/people-filter';
import { hasChosenStart } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { family, isGuest } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { compareKinGroups, kinGroupOf, kinGroupValue } from '#source/client/family/kin-groups';
import { LinkLevel } from '#source/client/family/link-level';
import {
  everyone,
  LifeState,
  listedPeople,
  MissingPart,
  peopleMatching,
} from '#source/client/people/people-filter';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { kinGroupText } from '#source/client/texts/kin-group-texts';
import { lifeTexts, missingTexts, peopleTexts } from '#source/client/texts/people-texts';

export function peopleFields(
  current: () => PeopleFilter,
  change: (changes: Partial<PeopleFilter>) => void,
): ReadonlyArray<FilterField> {
  const fieldOf = (key: keyof PeopleFilter, look: FieldLook): FilterField => ({
    ...look,
    choose: (choices): void => {
      change({ [key]: choices });
    },
    chosen: () => current()[key],
    name: `people-${key}`,
  });
  const branches = family().branches.map(({ id, name }) => ({ text: name, value: id }));
  return [
    fieldOf('branches', simpleLook(peopleTexts.branches, counted('branches', branches))),
    fieldOf('lives', simpleLook(peopleTexts.lives, countedTexts('lives', LifeState, lifeTexts))),
    fieldOf(
      'levels',
      simpleLook(
        peopleTexts.levels,
        countedTexts('levels', LinkLevel, confidenceTexts.shortLevels),
      ),
    ),
    fieldOf('kin', { hasSearch: true, label: peopleTexts.kin, options: kinOptions() }),
    fieldOf('ids', { hasSearch: true, label: peopleTexts.names, options: nameOptions() }),
    fieldOf(
      'missing',
      simpleLook(
        peopleTexts.missing,
        isGuest() ? [] : countedTexts('missing', MissingPart, missingTexts),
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
  kinds: Readonly<Record<string, T>>,
  texts: Readonly<Record<T, string>>,
): ReadonlyArray<ListedOption> {
  const options = Object.values(kinds).map((value) => ({ text: texts[value], value }));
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
