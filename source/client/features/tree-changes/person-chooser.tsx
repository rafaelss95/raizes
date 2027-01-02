import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { Hint } from '#source/client/design-system/form';
import { personSearch } from '#source/client/features/common/person-choices';
import { ChoiceField } from '#source/client/features/tree-changes/choice-field';
import { peopleOptions } from '#source/client/features/tree-changes/people-options';
import { SuggestionNote } from '#source/client/features/tree-changes/suggestion-note';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { choosePerson } from '#source/client/tree-changes/edit-flow';

export function PersonChooser({ suggestion }: PersonChooserProps): ReactNode {
  const options = useMemo(
    () => [{ text: treeChangesTexts.choosePerson, value: '' }, ...peopleOptions()],
    [],
  );
  return (
    <>
      <SuggestionNote suggestion={suggestion} />
      <ChoiceField
        label={treeChangesTexts.about}
        name="edit-person"
        onChoose={choosePerson}
        options={options}
        search={personSearch}
        start=""
      />
      <Hint>{treeChangesTexts.aboutHint}</Hint>
    </>
  );
}

type PersonChooserProps = { suggestion: FamilySuggestion | null };
