import type { ArchiveFilter } from '#source/client/archive/archive-filter';
import type { FilterField } from '#source/client/controls/filter-panel';
import type { ListedOption } from '#source/client/controls/multiselect-markup';
import { valueCounts } from '#source/client/archive/archive-filter';
import { family, findPerson, isGuest } from '#source/client/family/family-store';
import { searchedNames } from '#source/client/family/names';
import { newDocuments } from '#source/client/family/new-items';
import { NewsState, TraitKind } from '#source/client/family/person-traits';
import {
  archiveTexts,
  Certainty,
  groupTexts,
  PaperGroup,
  PictureKind,
} from '#source/client/texts/archive-texts';
import { peopleTexts } from '#source/client/texts/people-texts';
import { traitLabels, traitText } from '#source/client/texts/trait-texts';

const collator = new Intl.Collator('pt-BR', { numeric: true });

export function archiveFields(
  lists: ReadonlyArray<ArchiveList>,
  filter: ArchiveFilter,
  change: (changes: Partial<ArchiveFilter>) => void,
): ReadonlyArray<FilterField> {
  return lists.map(({ key, label, options }) => ({
    choose: (choices): void => {
      newDocuments.refresh();
      change({ [key]: choices });
    },
    chosen: () => filter[key],
    hasSearch: key === 'ids',
    label,
    name: `archive-${key}`,
    options,
  }));
}

export function archiveLists(): ReadonlyArray<ArchiveList> {
  const branches = family().branches.map(({ id, name }) => ({ text: name, value: id }));
  const { certainties, certainty, group, person, picture, pictures } = archiveTexts;
  return [
    { key: 'branches', label: peopleTexts.branches, options: counted('branches', branches) },
    {
      key: 'certainties',
      label: certainty,
      options: listed('certainties', Object.values(Certainty), certainties),
    },
    { key: 'eras', label: traitLabels[TraitKind.ERAS], options: eraOptions() },
    {
      key: 'groups',
      label: group,
      options: listed('groups', Object.values(PaperGroup), groupTexts),
    },
    { key: 'ids', label: person, options: personOptions() },
    { key: 'news', label: traitLabels[TraitKind.NEWS], options: newsOptions() },
    {
      key: 'pictures',
      label: picture,
      options: listed('pictures', Object.values(PictureKind), pictures),
    },
  ];
}

function counted(
  key: keyof ArchiveFilter,
  options: ReadonlyArray<ListedOption>,
): ReadonlyArray<ListedOption> {
  const counts = valueCounts(key);
  return options.flatMap((option) => {
    const count = counts.get(option.value) ?? 0;
    return count === 0 ? [] : [{ ...option, count }];
  });
}

function eraOptions(): ReadonlyArray<ListedOption> {
  return sorted(
    [...valueCounts('eras')].map(([value, count]) => ({
      count,
      text: traitText(TraitKind.ERAS, value, {}),
      value,
    })),
  );
}

function listed<T extends string>(
  key: keyof ArchiveFilter,
  values: ReadonlyArray<T>,
  texts: Readonly<Record<T, string>>,
): ReadonlyArray<ListedOption> {
  return sorted(
    counted(
      key,
      values.map((value) => ({ text: texts[value], value })),
    ),
  );
}

function newsOptions(): ReadonlyArray<ListedOption> {
  const counts = valueCounts('news');
  return isGuest()
    ? []
    : Object.values(NewsState).map((value) => ({
        count: counts.get(value) ?? 0,
        text: traitText(TraitKind.NEWS, value, {}),
        value,
      }));
}

function personOptions(): ReadonlyArray<ListedOption> {
  const options = [...valueCounts('ids')].flatMap(([id, count]) => {
    const person = findPerson(id);
    return person == null
      ? []
      : [{ count, otherNames: searchedNames(person), text: person.name, value: id }];
  });
  return sorted(options);
}

function sorted(options: ReadonlyArray<ListedOption>): ReadonlyArray<ListedOption> {
  return options.toSorted((one, other) => collator.compare(one.text, other.text));
}

export type ArchiveList = {
  key: keyof ArchiveFilter;
  label: string;
  options: ReadonlyArray<ListedOption>;
};
