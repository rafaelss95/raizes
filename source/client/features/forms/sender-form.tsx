import type { ReactNode } from 'react';
import type { FormWindow } from '#source/client/features/common/form-window';
import { ignoreFailure } from '#source/client/controls/elements';
import { Form } from '#source/client/design-system/form';
import { FormSize } from '#source/client/design-system/form-size';
import { FormFoot } from '#source/client/features/common/form-foot';
import { SenderChanger, SenderName, useSender } from '#source/client/features/common/sender-fields';
import { pageCopy } from '#source/client/texts/page-texts';

export function SenderForm(props: SenderFormProps): ReactNode {
  const { form, formId } = props;
  const sender = useSender(formId);
  return (
    <Form
      onSubmit={() => {
        props.onSend().catch(ignoreFailure);
      }}
      reference={form.reference}
      size={FormSize.PLAIN}
    >
      <SenderName example={pageCopy.nameExample} formId={formId} sender={sender} />
      {props.children}
      <SenderChanger sender={sender} />
      <FormFoot
        isSaving={form.isSaving}
        onCancel={props.onCancel}
        sendText={pageCopy.sendSuggestion}
        status={form.status}
      />
    </Form>
  );
}

type SenderFormProps = {
  children: ReactNode;
  form: FormWindow;
  formId: string;
  onCancel: () => void;
  onSend: () => Promise<void>;
};
