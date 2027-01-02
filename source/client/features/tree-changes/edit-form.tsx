import type { ReactNode, RefCallback } from 'react';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import { CheckField } from '#source/client/design-system/check-field';
import { Form } from '#source/client/design-system/form';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { PersonForm } from '#source/client/features/tree-changes/person-form';
import { RelativeForm } from '#source/client/features/tree-changes/relative-form';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { suggestedHypothesis } from '#source/client/tree-changes/edit-context';
import { EditTab } from '#source/client/tree-changes/edit-tab';
import { SuggestionAction } from '#source/infrastructure/wire-format';

export const EDIT_FORM = 'edit-form';
export const HYPOTHESIS_FIELD = 'edit-hypothesis';
export const MESSAGE_FIELD = 'edit-message';
const forms = {
  [EditTab.DATA]: PersonForm,
  [EditTab.HISTORY]: null,
  [EditTab.RELATIVE]: RelativeForm,
} satisfies Record<EditTab, unknown>;

export function EditForm({ context, onSubmit, reference, tab }: EditFormProps): ReactNode {
  const { suggestion } = context;
  const Fields = forms[tab];
  return (
    <Form
      id={EDIT_FORM}
      key={`${context.person.id} ${tab}`}
      onSubmit={onSubmit}
      reference={reference}
    >
      {Fields == null ? null : <Fields context={context} />}
      {suggestedHypothesis(suggestion) == null ? null : (
        <CheckField
          isChecked={suggestion?.action === SuggestionAction.APPROVE}
          label={treeChangesTexts.hypothesisClose}
          name={HYPOTHESIS_FIELD}
        />
      )}
      {suggestion == null ? null : (
        <TextAreaField
          label={treeChangesTexts.suggestionNote}
          maximumLength={1000}
          name={MESSAGE_FIELD}
        />
      )}
    </Form>
  );
}

type EditFormProps = {
  context: EditContext;
  onSubmit: () => void;
  reference: RefCallback<HTMLFormElement>;
  tab: EditTab;
};
