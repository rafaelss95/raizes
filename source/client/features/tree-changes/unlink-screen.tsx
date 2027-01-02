import type { ReactNode, RefCallback } from 'react';
import { useMemo } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { ShownStatus } from '#source/client/features/common/form-window';
import type { LinkChoice } from '#source/client/tree-changes/link-choices';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonKind, ButtonLook } from '#source/client/design-system/button';
import { FormStatus } from '#source/client/design-system/form';
import { WindowHeight } from '#source/client/design-system/window';
import { WindowMessage } from '#source/client/design-system/window-message';
import { family, findPerson, isKnownPerson } from '#source/client/family/family-store';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { AnswerArea } from '#source/client/features/common/answer-area';
import { useFormWindow } from '#source/client/features/common/form-window';
import { PageWindow } from '#source/client/features/common/page-window';
import { useEditorAccess } from '#source/client/features/tree-changes/editor-access';
import {
  REASON_FIELD,
  UNLINK_FORM,
  UnlinkForm,
} from '#source/client/features/tree-changes/unlink-form';
import { submittedForm, textIn } from '#source/client/forms/written-form';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { linkChoices } from '#source/client/tree-changes/link-choices';
import { removableRelatives } from '#source/client/tree-changes/link-removal';
import { saveTreeChange } from '#source/client/tree-changes/save-change';

export function UnlinkScreen({ onClose, value }: ScreenProps): ReactNode {
  return <UnlinkWindow key={value} onClose={onClose} personId={value} />;
}

function UnlinkFoot({ onCancel, status }: UnlinkFootProps): ReactNode {
  return (
    <>
      <FormStatus text={status.text} tone={status.tone} />
      <Button onPress={onCancel}>{unlinkTexts.cancel}</Button>
      <Button formId={UNLINK_FORM} kind={ButtonKind.SUBMIT} look={ButtonLook.PRIMARY}>
        {unlinkTexts.remove}
      </Button>
    </>
  );
}

function UnlinkWindow({ onClose, personId }: UnlinkWindowProps): ReactNode {
  const { access, askAgain: handleRetry } = useEditorAccess(WindowName.UNLINK, personId);
  const { reference, save, showProblem, status } = useFormWindow(WindowName.UNLINK);
  const isReady = access != null && access.failure == null;
  const subject = useMemo(() => (isReady ? subjectOf(personId) : null), [isReady, personId]);
  const send = async (form: HTMLFormElement, relativeIds: ReadonlyArray<string>): Promise<void> => {
    const reason = textIn(submittedForm(form), REASON_FIELD);
    if (reason.length === 0) {
      showProblem(unlinkTexts.reasonMissing, REASON_FIELD);
      return;
    }
    const change = { kind: ChangeKind.LINK, personId, reason, relativeIds } as const;
    const isSaved = await save(
      () => saveTreeChange(change, { note: '', suggestionId: '' }),
      unlinkTexts.saving,
    );
    if (isSaved && isKnownPerson(personId)) {
      pageAction('openPerson')(personId);
    }
  };
  return (
    <PageWindow
      foot={subject == null ? null : <UnlinkFoot onCancel={onClose} status={status} />}
      height={WindowHeight.STEADY}
      isLive
      mark={<AdminBadge />}
      title={pageCopy.unlink}
    >
      <AnswerArea
        answer={access}
        failure={access?.failure}
        onRetry={handleRetry}
        waitingText={loadingTexts.unlink}
      >
        {() => (
          <UnlinkBody
            onSubmit={(form, relativeIds) => {
              send(form, relativeIds).catch(ignoreFailure);
            }}
            reference={reference}
            subject={subject}
          />
        )}
      </AnswerArea>
    </PageWindow>
  );
}

function UnlinkBody({ onSubmit, reference, subject }: UnlinkBodyProps): ReactNode {
  return subject == null ? (
    <WindowMessage text={unlinkTexts.settled} />
  ) : (
    <UnlinkForm
      choices={subject.choices}
      onSubmit={onSubmit}
      person={subject.person}
      reference={reference}
    />
  );
}

function subjectOf(personId: string): Subject | null {
  const person = findPerson(personId);
  const choices = linkChoices(removableRelatives(family(), personId), family());
  return person == null || choices.length === 0 ? null : { choices, person };
}

type Subject = { choices: ReadonlyArray<LinkChoice>; person: Person };

type UnlinkBodyProps = {
  onSubmit: (form: HTMLFormElement, relativeIds: ReadonlyArray<string>) => void;
  reference: RefCallback<HTMLFormElement>;
  subject: Subject | null;
};

type UnlinkFootProps = { onCancel: () => void; status: ShownStatus };

type UnlinkWindowProps = { onClose: () => void; personId: string };
