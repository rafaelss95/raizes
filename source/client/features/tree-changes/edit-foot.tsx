import type { ReactNode } from 'react';
import type { FormWindow } from '#source/client/features/common/form-window';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonKind, ButtonLook } from '#source/client/design-system/button';
import { FormStatus } from '#source/client/design-system/form';
import { EDIT_FORM, MESSAGE_FIELD } from '#source/client/features/tree-changes/edit-form';
import { textIn } from '#source/client/forms/written-form';
import { answerSuggestion } from '#source/client/suggestions/suggestions-client';
import { doneText } from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { SuggestionStatus } from '#source/infrastructure/wire-format';

export function EditFoot({ form, hasForm, newSuggestion }: EditFootProps): ReactNode {
  const { status } = form;
  return (
    <>
      <FormStatus text={status.text} tone={status.tone} />
      {newSuggestion == null ? null : (
        <Button
          onPress={() => {
            approveOnly(form, newSuggestion).catch(ignoreFailure);
          }}
        >
          {treeChangesTexts.approveOnly}
        </Button>
      )}
      {hasForm ? (
        <Button formId={EDIT_FORM} kind={ButtonKind.SUBMIT} look={ButtonLook.PRIMARY}>
          {newSuggestion == null ? treeChangesTexts.add : treeChangesTexts.approveAdd}
        </Button>
      ) : null}
    </>
  );
}

async function approveOnly(form: FormWindow, { id }: FamilySuggestion): Promise<void> {
  const note = textIn(form.written(), MESSAGE_FIELD);
  const isApproved = await form.save(async () => {
    const { failure } = await answerSuggestion(id, SuggestionStatus.APPROVED, note);
    return failure;
  }, treeChangesTexts.saving);
  if (isApproved) {
    pageAction('showToast')(doneText(SuggestionStatus.APPROVED));
    pageAction('openSuggestions')();
  }
}

type EditFootProps = { form: FormWindow; hasForm: boolean; newSuggestion: FamilySuggestion | null };
