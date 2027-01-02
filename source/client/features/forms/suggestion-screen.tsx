import type { ReactNode } from 'react';
import { useId, useMemo } from 'react';
import type { FormWindow } from '#source/client/features/common/form-window';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { useStore } from '#source/client/app/use-store';
import { Hint } from '#source/client/design-system/form';
import { FormBoxWindow } from '#source/client/design-system/form-box-window';
import { SelectField } from '#source/client/design-system/select-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { useFormWindow } from '#source/client/features/common/form-window';
import { peopleOptions } from '#source/client/features/common/people-options';
import { personSearch } from '#source/client/features/common/person-choices';
import { AttachmentList } from '#source/client/features/forms/attachment-list';
import { SenderForm } from '#source/client/features/forms/sender-form';
import { attachmentStore, clearSentAttachments } from '#source/client/forms/attachments';
import { firstFieldId, nameFieldIdIn, senderNameIn } from '#source/client/forms/sender-choice';
import { sendSuggestion, suggestionStore } from '#source/client/forms/suggestion-flow';
import { textIn } from '#source/client/forms/written-form';
import { commonTexts } from '#source/client/texts/common-texts';
import { attachedFilesText, formCopy, suggestionCopy } from '#source/client/texts/forms-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const MESSAGE_FIELD = 'message';
const PERSON_FIELD = 'person';

export function SuggestionScreen({ onClose, value }: ScreenProps): ReactNode {
  return <SuggestionWindow key={useStore(suggestionStore)} onClose={onClose} personId={value} />;
}

function SuggestionWindow({ onClose, personId }: SuggestionWindowProps): ReactNode {
  const formId = useId();
  const messageId = `${formId}-message`;
  const firstId = useMemo(() => firstFieldId(formId, messageId), [formId, messageId]);
  const form = useFormWindow(WindowName.SUGGESTION);
  const people = useMemo(
    () => [{ text: suggestionCopy.generalPerson, value: '' }, ...peopleOptions()],
    [],
  );
  return (
    <FormBoxWindow
      closeLabel={commonTexts.close}
      firstFieldId={firstId}
      title={pageShellTexts.suggest}
    >
      <Hint>{pageCopy.suggestionHint}</Hint>
      <SenderForm form={form} formId={formId} onCancel={onClose} onSend={() => send(form, formId)}>
        <SelectField
          label={pageCopy.aboutWhom}
          name={PERSON_FIELD}
          onChange={(chosen) => openedWindow(WindowName.SUGGESTION, chosen)}
          options={people}
          search={personSearch}
          value={personId}
        />
        <TextAreaField
          example={pageCopy.suggestionExample}
          id={messageId}
          label={pageCopy.suggestionQuestion}
          maximumLength={2000}
          name={MESSAGE_FIELD}
        />
        <AttachmentList onProblem={(problem) => form.showProblem(problem ?? '', null)} />
      </SenderForm>
    </FormBoxWindow>
  );
}

async function send(form: FormWindow, formId: string): Promise<void> {
  const written = form.written();
  const author = senderNameIn(written);
  const fileCount = attachmentStore.current().length;
  const message =
    textIn(written, MESSAGE_FIELD) || (fileCount === 0 ? '' : attachedFilesText(fileCount));
  if (author.length === 0) {
    form.showProblem(formCopy.nameMissing, nameFieldIdIn(written, formId));
    return;
  }
  if (message.length === 0) {
    form.showProblem(suggestionCopy.messageMissing, null);
    return;
  }
  const suggestion = { author, message, personId: textIn(written, PERSON_FIELD) };
  let failure: string | null = null;
  await form.save(
    async () => {
      failure = await sendSuggestion(suggestion);
      return failure;
    },
    formCopy.saving,
    MESSAGE_FIELD,
  );
  if (failure == null) {
    clearSentAttachments();
  }
}

type SuggestionWindowProps = { onClose: () => void; personId: string };
