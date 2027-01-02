import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { SelectOption } from '#source/client/design-system/select-types';
import type { Godparent, Person } from '#source/client/family/family-types';
import { FactFold } from '#source/client/design-system/fact-fold';
import { Hint, OptionalFields } from '#source/client/design-system/form';
import { godparentName } from '#source/client/family/godparents';
import { personSearch } from '#source/client/features/common/person-choices';
import { ChoiceField } from '#source/client/features/tree-changes/choice-field';
import { peopleOptions } from '#source/client/features/tree-changes/people-options';
import { ShortField } from '#source/client/features/tree-changes/person-fields';
import { godparentTexts } from '#source/client/texts/godparent-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { OUTSIDE_TREE, slotNames } from '#source/client/tree-changes/godparent-fields';

const NAME_SEPARATOR = ', ';

export function GodparentFields({ person }: GodparentFieldsProps): ReactNode {
  const { godparents = [], id } = person;
  const options = useMemo(
    () => [
      { text: godparentTexts.nobody, value: '' },
      { text: godparentTexts.outsideTree, value: OUTSIDE_TREE },
      ...peopleOptions().filter(({ value }) => value !== id),
    ],
    [id],
  );
  const shown = godparents.map((godparent) => godparentName(godparent)).join(NAME_SEPARATOR);
  return (
    <FactFold title={godparentTexts.godparents} value={shown || treeChangesTexts.emptyValue}>
      <Hint>{godparentTexts.hint}</Hint>
      {slotNames(person).map((name, index) => (
        <GodparentSlot
          godparent={godparents[index] ?? null}
          key={name}
          label={godparentTexts.slot(index + 1)}
          name={name}
          options={options}
        />
      ))}
    </FactFold>
  );
}

function GodparentSlot({ godparent, label, name, options }: GodparentSlotProps): ReactNode {
  const start = godparent == null ? '' : (godparent.personId ?? OUTSIDE_TREE);
  const [chosen, setChosen] = useState(start);
  return (
    <>
      <ChoiceField
        label={label}
        name={name}
        onChoose={setChosen}
        options={options}
        search={personSearch}
        start={start}
      />
      <OptionalFields isShown={chosen === OUTSIDE_TREE}>
        <ShortField
          label={godparentTexts.name}
          name={`${name}-name`}
          start={godparent?.name ?? ''}
        />
      </OptionalFields>
    </>
  );
}

type GodparentFieldsProps = { person: Person };

type GodparentSlotProps = {
  godparent: Godparent | null;
  label: string;
  name: string;
  options: ReadonlyArray<SelectOption>;
};
