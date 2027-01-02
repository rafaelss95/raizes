import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import { CheckField } from '#source/client/design-system/check-field';
import { HiddenField, Hint, OptionalFields } from '#source/client/design-system/form';
import { personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { partnerIds } from '#source/client/family/relatives';
import { ChoiceField } from '#source/client/features/tree-changes/choice-field';
import { ParentageFields } from '#source/client/features/tree-changes/parentage-fields';
import {
  FactFields,
  NameField,
  NotesField,
  SexField,
} from '#source/client/features/tree-changes/person-fields';
import { relationNames, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { Relation } from '#source/client/tree-changes/change-types';
import { suggestedNotes } from '#source/client/tree-changes/edit-context';
import { emptyFact } from '#source/client/tree-changes/person-facts';
import { relationOrNull } from '#source/client/tree-changes/read-change';
import {
  hasOneParent,
  openRelations,
  RELATION_FIELD,
  relationsOf,
} from '#source/client/tree-changes/relation-fields';
import { ADDED_ID_FIELD, relativeFields } from '#source/client/tree-changes/relative-form';
import { toldParent } from '#source/client/tree-changes/told-answer';
import { readFact } from '#source/client/tree-changes/written-facts';

const blankFact = readFact(emptyFact);
const blankRelative = { isDeceased: false, name: '', relation: Relation.CHILD };

export function RelativeForm({ context: { person, suggestion } }: RelativeFormProps): ReactNode {
  const addedId = useMemo(() => `added-${crypto.randomUUID()}`, []);
  const { isDeceased, name, relation: start } = toldParent(suggestion) ?? blankRelative;
  const [relation, setRelation] = useState(start);
  return (
    <>
      <HiddenField name={ADDED_ID_FIELD} value={addedId} />
      <ChoiceField
        label={treeChangesTexts.relation}
        name={RELATION_FIELD}
        onChoose={(value) => setRelation(relationOrNull(value) ?? Relation.CHILD)}
        options={openRelations(person).map((value) => ({ text: relationNames[value], value }))}
        start={start}
      />
      <NameField name={name} />
      <OptionalFields isShown={relationsOf.sex.includes(relation)}>
        <SexField sex={null} />
      </OptionalFields>
      <OptionalFields isShown={relationsOf.otherParent.includes(relation)}>
        <OtherParentField person={person} />
      </OptionalFields>
      <OptionalFields isShown={hasOneParent(person) && relationsOf.couple.includes(relation)}>
        <CheckField label={treeChangesTexts.couple} name="edit-couple" />
      </OptionalFields>
      <CheckField isChecked={isDeceased} label={treeChangesTexts.dead} name="edit-deceased" />
      {relativeFields.map((field) => (
        <FactFields fact={blankFact} field={field} isOpen={false} key={field} />
      ))}
      <Hint>{treeChangesTexts.placeHint}</Hint>
      <ParentageFields
        isShown={relationsOf.parentage.includes(relation)}
        person={null}
        proof={Proof.FAMILY}
      />
      <NotesField notes={suggestedNotes(suggestion)} />
    </>
  );
}

function OtherParentField({ person }: OtherParentFieldProps): ReactNode {
  const partners = partnerIds(person.id).map((id) => ({ text: personOf(id).name, value: id }));
  const [onlyPartner = null] = partners.length === 1 ? partners : [];
  return (
    <ChoiceField
      label={treeChangesTexts.otherParent}
      name="edit-other-parent"
      options={[...partners, { text: treeChangesTexts.unknown, value: '' }]}
      start={onlyPartner?.value ?? ''}
    />
  );
}

type OtherParentFieldProps = { person: Person };

type RelativeFormProps = { context: EditContext };
