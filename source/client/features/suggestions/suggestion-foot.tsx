import type { ReactNode } from 'react';
import { useState } from 'react';
import type { NoteForm } from '#source/client/suggestions/note-forms';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonKind, ButtonLook } from '#source/client/design-system/button';
import { FootNote } from '#source/client/design-system/foot-note';
import { Hint, StatusTone } from '#source/client/design-system/form';
import { submittedForm, textIn } from '#source/client/forms/written-form';
import {
  discardForm,
  NoteNeed,
  questionForm,
  refusalForm,
  replyForm,
} from '#source/client/suggestions/note-forms';
import { answer, approve, isDiscard } from '#source/client/suggestions/review-flow';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { SuggestionStatus } from '#source/infrastructure/wire-format';

const NOTE_FIELD = 'note';

export function SuggestionFoot({ isReviewer, suggestion }: SuggestionFootProps): ReactNode {
  const [form, setForm] = useState<NoteForm | null>(null);
  if (!isReviewer) {
    return <Note form={replyForm} onCancel={null} suggestion={suggestion} />;
  }
  return form == null ? (
    <ReviewActions onWrite={setForm} suggestion={suggestion} />
  ) : (
    <Note form={form} onCancel={() => setForm(null)} suggestion={suggestion} />
  );
}

function Note({ form, onCancel, suggestion }: NoteProps): ReactNode {
  const [status, setStatus] = useState({ text: form.hint, tone: StatusTone.QUIET });
  const send = async (element: HTMLFormElement): Promise<void> => {
    const text = textIn(submittedForm(element), NOTE_FIELD);
    if (text.length === 0 && form.need === NoteNeed.REQUIRED) {
      setStatus({ text: suggestionsTexts.textMissing, tone: StatusTone.ERROR });
      focusNote(element);
      return;
    }
    setStatus({ text: suggestionsTexts.saving, tone: StatusTone.QUIET });
    const failure = await form.send(suggestion, text);
    if (failure == null) {
      return;
    }
    if (element.isConnected) {
      setStatus({ text: failure, tone: StatusTone.ERROR });
    } else {
      pageAction('showToast')(failure);
    }
  };
  const cancel =
    onCancel == null ? null : <Button onPress={onCancel}>{suggestionsTexts.cancel}</Button>;
  const isRefusal = form === refusalForm;
  return (
    <FootNote
      example={form.example}
      hasFocus={onCancel != null}
      label={form.label}
      maximumLength={1000}
      name={NOTE_FIELD}
      onSubmit={(element) => {
        send(element).catch(ignoreFailure);
      }}
      status={status.text}
      tone={status.tone}
    >
      {isRefusal ? null : cancel}
      <Button kind={ButtonKind.SUBMIT} look={isRefusal ? ButtonLook.DANGER : ButtonLook.PRIMARY}>
        {form.button}
      </Button>
      {isRefusal ? cancel : null}
    </FootNote>
  );
}

function OpenActions({ onWrite, suggestion }: ReviewActionsProps): ReactNode {
  const { hasSender, isOwn, status } = suggestion;
  return (
    <>
      {isOwn && status === SuggestionStatus.WAITING ? (
        <Button onPress={() => onWrite(replyForm)}>{suggestionsTexts.replyOwn}</Button>
      ) : null}
      {hasSender ? null : <Hint>{suggestionsTexts.unknownSender}</Hint>}
      <Button onPress={() => onWrite(refusalForm)}>{suggestionsTexts.refuse}</Button>
      {hasSender ? (
        <Button onPress={() => onWrite(questionForm)}>{suggestionsTexts.ask}</Button>
      ) : null}
    </>
  );
}

function ReviewActions({ onWrite, suggestion }: ReviewActionsProps): ReactNode {
  const change = (next: SuggestionStatus): void => {
    answerAtOnce(suggestion, next).catch(ignoreFailure);
  };
  const reopen = (
    <Button onPress={() => change(SuggestionStatus.PENDING)}>{suggestionsTexts.reopen}</Button>
  );
  const handleApprove = (): void => {
    if (isDiscard(suggestion)) {
      onWrite(discardForm);
    } else {
      approve(suggestion);
    }
  };
  const open = (
    <>
      <OpenActions onWrite={onWrite} suggestion={suggestion} />
      <Button look={ButtonLook.PRIMARY} onPress={handleApprove}>
        {suggestionsTexts.approve}
      </Button>
    </>
  );
  switch (suggestion.status) {
    case SuggestionStatus.ADDED:
      return reopen;
    case SuggestionStatus.APPROVED:
      return (
        <>
          {reopen}
          <Button onPress={() => change(SuggestionStatus.ADDED)}>{suggestionsTexts.added}</Button>
          <Button look={ButtonLook.PRIMARY} onPress={handleApprove}>
            {treeChangesTexts.add}
          </Button>
        </>
      );
    case SuggestionStatus.PENDING:
      return open;
    case SuggestionStatus.REFUSED:
    case SuggestionStatus.REVIEWED:
      return reopen;
    case SuggestionStatus.WAITING:
      return open;
  }
}

async function answerAtOnce(suggestion: FamilySuggestion, next: SuggestionStatus): Promise<void> {
  const failure = await answer(suggestion, next, '');
  if (failure != null) {
    pageAction('showToast')(failure);
  }
}

function focusNote(form: HTMLFormElement): void {
  const field = form.elements.namedItem(NOTE_FIELD);
  if (field instanceof HTMLElement) {
    field.focus({ preventScroll: true });
  }
}

type NoteProps = { form: NoteForm; onCancel: (() => void) | null; suggestion: FamilySuggestion };

type ReviewActionsProps = { onWrite: (form: NoteForm) => void; suggestion: FamilySuggestion };

type SuggestionFootProps = { isReviewer: boolean; suggestion: FamilySuggestion };
