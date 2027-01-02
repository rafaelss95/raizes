import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Person } from '#source/client/family/family-types';
import { OptionalFields } from '#source/client/design-system/form';
import { Proof } from '#source/client/family/family-types';
import { parentsNote } from '#source/client/family/link-doubt';
import { ProofField, ShortField } from '#source/client/features/tree-changes/person-fields';
import { parentageProofNames, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import {
  MISSING_FIELD,
  PARENTAGE_FIELD,
  REASON_FIELD,
  writtenDoubt,
} from '#source/client/tree-changes/doubt-fields';
import { proofOrNull } from '#source/client/tree-changes/read-change';

export function ParentageFields(props: ParentageFieldsProps): ReactNode {
  const { children, isShown, person, proof } = props;
  const [chosen, setChosen] = useState<Proof | null>(proof);
  const { missing, reason } = writtenDoubt(person == null ? null : parentsNote(person));
  return (
    <>
      <OptionalFields isShown={isShown}>
        <ProofField
          chosen={proof}
          label={treeChangesTexts.parentage}
          name={PARENTAGE_FIELD}
          names={parentageProofNames}
          onChoose={(value) => setChosen(proofOrNull(value))}
        />
      </OptionalFields>
      {children}
      <OptionalFields isShown={isShown && chosen === Proof.PROBABLE}>
        <ShortField
          example={treeChangesTexts.doubtReasonExample}
          label={treeChangesTexts.doubtReason}
          name={REASON_FIELD}
          start={reason}
        />
        <ShortField
          example={treeChangesTexts.doubtMissingExample}
          label={treeChangesTexts.doubtMissing}
          name={MISSING_FIELD}
          start={missing}
        />
      </OptionalFields>
    </>
  );
}

type ParentageFieldsProps = {
  children?: ReactNode;
  isShown: boolean;
  person: Person | null;
  proof: Proof;
};
