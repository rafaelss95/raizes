import type { ReactNode } from 'react';
import type { ShownStatus } from '#source/client/features/common/form-window';
import { Button, ButtonKind, ButtonLook } from '#source/client/design-system/button';
import { FormMessage } from '#source/client/design-system/form';
import { FormActions } from '#source/client/design-system/inline-form';
import { pageCopy } from '#source/client/texts/page-texts';

export function FormFoot({ isSaving, onCancel, sendText, status }: FormFootProps): ReactNode {
  return (
    <>
      <FormMessage text={status.text} tone={status.tone} />
      <FormActions>
        <Button onPress={onCancel}>{pageCopy.cancel}</Button>
        <Button isDisabled={isSaving} kind={ButtonKind.SUBMIT} look={ButtonLook.PRIMARY}>
          {sendText}
        </Button>
      </FormActions>
    </>
  );
}

type FormFootProps = {
  isSaving: boolean;
  onCancel: () => void;
  sendText: string;
  status: ShownStatus;
};
