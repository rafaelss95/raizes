import type { JsonRecord } from '#source/infrastructure/json-values';
import { currentPermissions } from '#source/client/access/access-role';
import { canEditPerson } from '#source/client/access/edit-right';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { Store } from '#source/client/app/store';
import { showToast } from '#source/client/controls/messages';
import { findPerson, isKnownPerson } from '#source/client/family/family-store';
import { clearAttachments, uploadAttachments } from '#source/client/forms/attachments';
import { postSuggestion, sentAs } from '#source/client/forms/submission';
import { suggestionCopy } from '#source/client/texts/forms-texts';
import { SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

export const suggestionStore = new Store(0);

export function beginSuggestion(personId: string): string {
  clearAttachments();
  suggestionStore.change(suggestionStore.current() + 1);
  return isKnownPerson(personId) ? personId : '';
}

export function canSuggest(personId: string): boolean {
  if (editsDirectly(personId)) {
    return false;
  }
  if (!currentPermissions().canSend) {
    showToast(suggestionCopy.profileRefusal);
    return false;
  }
  return true;
}

export function openSuggestion(personId: string | null): void {
  showWindow(WindowName.SUGGESTION, personId ?? '');
}

export async function sendSuggestion(suggestion: WrittenSuggestion): Promise<string | null> {
  const { author, message, personId } = suggestion;
  const failure = await sentAs(author, () =>
    postWithFiles({
      [wireFields.author]: author,
      [wireFields.kind]: personId.length === 0 ? SuggestionKind.GENERAL : SuggestionKind.PERSON,
      [wireFields.message]: message,
      [wireFields.personId]: personId,
      [wireFields.personName]: findPerson(personId)?.name ?? suggestionCopy.generalPerson,
    }),
  );
  if (failure == null) {
    showToast(suggestionCopy.sent);
  }
  return failure;
}

function editsDirectly(personId: string): boolean {
  return currentPermissions().canEdit && (!isKnownPerson(personId) || canEditPerson(personId));
}

async function postWithFiles(fields: JsonRecord): Promise<Response> {
  const { files, refusal } = await uploadAttachments();
  return refusal ?? postSuggestion({ ...fields, [wireFields.files]: files });
}

type WrittenSuggestion = { author: string; message: string; personId: string };
