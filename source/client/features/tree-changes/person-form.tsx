import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import { CheckField } from '#source/client/design-system/check-field';
import { Hint } from '#source/client/design-system/form';
import { parentIds } from '#source/client/family/relatives';
import { GodparentFields } from '#source/client/features/tree-changes/godparent-fields';
import { ParentageFields } from '#source/client/features/tree-changes/parentage-fields';
import {
  FactFields,
  NameField,
  NotesField,
  SexField,
} from '#source/client/features/tree-changes/person-fields';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { suggestedNotes } from '#source/client/tree-changes/edit-context';
import { factOf } from '#source/client/tree-changes/person-facts';
import {
  shownFields,
  shownNotes,
  shownParentage,
  suggestedFact,
} from '#source/client/tree-changes/person-form';
import { readFact } from '#source/client/tree-changes/written-facts';

export function PersonForm({ context }: PersonFormProps): ReactNode {
  const { person, suggestion } = context;
  const facts = useMemo(() => startFacts(context), [context]);
  return (
    <>
      <NameField name={person.name} />
      <SexField sex={person.sex ?? null} />
      {person.isDeceased === true ? null : (
        <CheckField label={treeChangesTexts.dead} name="edit-deceased" />
      )}
      {facts.map(({ fact, field, isOpen }) => (
        <FactFields fact={fact} field={field} isOpen={isOpen} key={field} />
      ))}
      <GodparentFields person={person} />
      <Hint>{treeChangesTexts.placeHint}</Hint>
      {parentIds(person.id).length === 0 ? null : (
        <ParentageFields isShown person={person} proof={shownParentage(person)}>
          <Hint>{treeChangesTexts.parentageHint}</Hint>
        </ParentageFields>
      )}
      <NotesField notes={[shownNotes(person), suggestedNotes(suggestion)].flat()} />
    </>
  );
}

function startFacts({ person, suggestion }: EditContext): ReadonlyArray<StartFact> {
  return shownFields.map((field) => {
    const known = readFact(factOf(person, field));
    const suggested = suggestedFact(field, known, suggestion);
    return { fact: suggested ?? known, field, isOpen: suggested != null };
  });
}

type PersonFormProps = { context: EditContext };

type StartFact = Parameters<typeof FactFields>[0];
