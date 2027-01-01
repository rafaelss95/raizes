import type { JsonRecord } from '#source/infrastructure/json-values';
import { currentPermissions } from '#source/client/access/access-role';
import { canEditPerson } from '#source/client/access/edit-right';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { showToast } from '#source/client/controls/messages';
import { closeSelects, enhanceSelect, syncSelects } from '#source/client/controls/select-menu';
import { focusDialog, returnFocus } from '#source/client/dialogs/dialog-focus';
import { confirmDiscard, rememberFormValues } from '#source/client/dialogs/discard-confirmation';
import { family, findPerson, isKnownPerson } from '#source/client/family/family-store';
import { comparePeople } from '#source/client/family/people-list';
import {
  attachmentCount,
  clearAttachments,
  clearSentAttachments,
  startAttachments,
  uploadAttachments,
} from '#source/client/forms/attachments';
import { listenToFormDialog } from '#source/client/forms/form-dialog';
import { showFormError, showFormStatus } from '#source/client/forms/form-status';
import {
  chosenSenderName,
  firstFieldOf,
  focusSenderName,
  setUpSender,
} from '#source/client/forms/sender';
import { postSuggestion, submitForm } from '#source/client/forms/submission';
import { elementOf } from '#source/client/page/dom';
import { attachedFilesText, formCopy, suggestionCopy } from '#source/client/texts/forms-texts';
import { SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

const FORM = 'suggestion';

function openSuggestion(personId: string | null): void {
  if (editsDirectly(personId)) {
    closedWindow(WindowName.SUGGESTION);
    return;
  }
  if (!currentPermissions().canSend) {
    showToast(suggestionCopy.profileRefusal);
    return;
  }
  setUpSender(FORM);
  clearAttachments();
  fillPeople();
  personField().value = isKnownPerson(personId) ? personId : '';
  syncSelects();
  messageField().value = '';
  showFormStatus(FORM, null);
  elementOf('suggestion-send', HTMLButtonElement).disabled = false;
  suggestionDialog().hidden = false;
  openedWindow(WindowName.SUGGESTION, personField().value);
  focusDialog(suggestionDialog());
  firstFieldOf(FORM).focus({ preventScroll: true });
  rememberFormValues(FORM);
}

export function startSuggestionForm(): void {
  registerPageActions({ openSuggestion });
  startAttachments();
  enhanceSelect(personField(), true);
  fillPeople();
  syncSelects();
  personField().addEventListener('change', () => {
    openedWindow(WindowName.SUGGESTION, personField().value);
  });
  const closeWithQuestion = (): void => {
    if (!confirmDiscard(FORM, closeSuggestion)) {
      closeSuggestion();
    }
  };
  registerWindow(WindowName.SUGGESTION, { close: closeWithQuestion, open: openSuggestion });
  listenToFormDialog({ closeWithQuestion, form: FORM, submit: submitSuggestion });
}

function closeSuggestion(): void {
  closeSelects();
  suggestionDialog().hidden = true;
  closedWindow(WindowName.SUGGESTION);
  returnFocus(suggestionDialog());
}

function editsDirectly(personId: string | null): boolean {
  return (
    currentPermissions().canEdit &&
    (personId == null || !isKnownPerson(personId) || canEditPerson(personId))
  );
}

function fillPeople(): void {
  const people = [...family().people].toSorted(comparePeople);
  personField().replaceChildren(
    new Option(suggestionCopy.generalPerson, ''),
    ...people.map(({ id, name }) => new Option(name, id)),
  );
}

function messageField(): HTMLTextAreaElement {
  return elementOf('suggestion-message', HTMLTextAreaElement);
}

function personField(): HTMLSelectElement {
  return elementOf('suggestion-person', HTMLSelectElement);
}

async function sendSuggestion(fields: JsonRecord): Promise<Response> {
  const { files, refusal } = await uploadAttachments();
  return refusal ?? postSuggestion({ ...fields, [wireFields.files]: files });
}

async function submitSuggestion(): Promise<void> {
  const author = chosenSenderName(FORM);
  const fileCount = attachmentCount();
  const message =
    messageField().value.trim() || (fileCount === 0 ? '' : attachedFilesText(fileCount));
  const personId = personField().value;
  if (author.length === 0) {
    showFormError(FORM, formCopy.nameMissing);
    focusSenderName(FORM);
    return;
  }
  if (message.length === 0) {
    showFormError(FORM, suggestionCopy.messageMissing);
    return;
  }
  await submitForm({
    author,
    form: FORM,
    onSent: (hasNewDraft) => {
      clearSentAttachments();
      if (!hasNewDraft) {
        closeSuggestion();
      }
      showToast(suggestionCopy.sent);
    },
    send: () =>
      sendSuggestion({
        [wireFields.author]: author,
        [wireFields.kind]: personId.length === 0 ? SuggestionKind.GENERAL : SuggestionKind.PERSON,
        [wireFields.message]: message,
        [wireFields.personId]: personId,
        [wireFields.personName]: findPerson(personId)?.name ?? suggestionCopy.generalPerson,
      }),
  });
}

function suggestionDialog(): HTMLElement {
  return elementOf('suggestion-modal', HTMLElement);
}
