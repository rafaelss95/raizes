import type { ReactNode } from 'react';
import { useId, useMemo, useState } from 'react';
import type { Hypothesis } from '#source/client/family/family-types';
import type { FormWindow } from '#source/client/features/common/form-window';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { useStore } from '#source/client/app/use-store';
import { Hint } from '#source/client/design-system/form';
import { FormBoxWindow } from '#source/client/design-system/form-box-window';
import { HypothesisSummary } from '#source/client/design-system/hypothesis-summary';
import { SelectField } from '#source/client/design-system/select-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { family } from '#source/client/family/family-store';
import { useFormWindow } from '#source/client/features/common/form-window';
import { SenderForm } from '#source/client/features/forms/sender-form';
import {
  comeBack,
  findHypothesis,
  hypothesisStore,
  sendReview,
} from '#source/client/forms/hypothesis-flow';
import { firstFieldId, nameFieldIdIn, senderNameIn } from '#source/client/forms/sender-choice';
import { textIn } from '#source/client/forms/written-form';
import { commonTexts } from '#source/client/texts/common-texts';
import { formCopy, hypothesisCopy } from '#source/client/texts/forms-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { SuggestionAction } from '#source/infrastructure/wire-format';

const ACTION_FIELD = 'action';
const APPROVAL: string = SuggestionAction.APPROVE;
const MESSAGE_FIELD = 'message';
const actions = [
  { text: pageCopy.approve, value: SuggestionAction.APPROVE },
  { text: pageCopy.adjust, value: SuggestionAction.ADJUST },
  { text: pageCopy.rejectHypothesis, value: SuggestionAction.DISCARD },
];
const DETAILS_EXAMPLE = pageCopy.hypothesisExample({ exampleYear: 1915 });

export function HypothesisScreen({ value }: ScreenProps): ReactNode {
  const openNumber = useStore(hypothesisStore);
  const hypothesis = findHypothesis(value);
  return hypothesis == null ? null : <HypothesisWindow hypothesis={hypothesis} key={openNumber} />;
}

function HypothesisWindow({ hypothesis }: HypothesisWindowProps): ReactNode {
  const formId = useId();
  const messageId = `${formId}-message`;
  const firstId = useMemo(() => firstFieldId(formId, messageId), [formId, messageId]);
  const [action, setAction] = useState(APPROVAL);
  const form = useFormWindow(WindowName.HYPOTHESIS);
  const handleClose = (): void =>
    form.leaveForm(() => {
      closeWindow(WindowName.HYPOTHESIS);
      comeBack();
    });
  return (
    <FormBoxWindow
      closeLabel={commonTexts.close}
      firstFieldId={firstId}
      onClose={handleClose}
      title={pageCopy.reviewHypothesis}
    >
      <HypothesisSummary
        branch={hypothesis.branch}
        meaning={hypothesis.isClue ? hypothesisCopy.outsideTree : hypothesisCopy.insideTree}
        name={hypothesis.title}
      />
      <Hint>{`${pageCopy.reviewBefore} ${family().reviewerName} ${pageCopy.reviewAfter}`}</Hint>
      <SenderForm
        form={form}
        formId={formId}
        onCancel={handleClose}
        onSend={() => send(form, formId, hypothesis)}
      >
        <SelectField
          label={pageCopy.hypothesisAction}
          name={ACTION_FIELD}
          onChange={setAction}
          options={actions}
          value={action}
        />
        <TextAreaField
          example={DETAILS_EXAMPLE}
          id={messageId}
          label={
            action === APPROVAL ? hypothesisCopy.optionalDetails : hypothesisCopy.requiredDetails
          }
          maximumLength={2000}
          name={MESSAGE_FIELD}
        />
      </SenderForm>
    </FormBoxWindow>
  );
}

async function send(form: FormWindow, formId: string, hypothesis: Hypothesis): Promise<void> {
  const written = form.written();
  const action = textIn(written, ACTION_FIELD);
  const author = senderNameIn(written);
  const message = textIn(written, MESSAGE_FIELD);
  if (author.length === 0) {
    form.showProblem(formCopy.nameMissing, nameFieldIdIn(written, formId));
    return;
  }
  if (message.length === 0 && action !== APPROVAL) {
    form.showProblem(hypothesisCopy.detailsMissing, null);
    return;
  }
  const review = { action, author, hypothesis, message };
  if (await form.save(() => sendReview(review), formCopy.saving, MESSAGE_FIELD)) {
    comeBack();
  }
}

type HypothesisWindowProps = { hypothesis: Hypothesis };
