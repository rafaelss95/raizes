import type { WrittenForm } from '#source/client/forms/written-form';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { isViewerLinked } from '#source/client/app/start-person';
import { currentViewerId } from '#source/client/app/viewer';
import { findPerson } from '#source/client/family/family-store';
import { peopleWithAccess } from '#source/client/family/people-list';
import { textIn } from '#source/client/forms/written-form';

export const OTHER_PERSON = '__other__';

export enum SenderField {
  OTHER = 'otherSender',
  PERSON = 'sender',
}

export function firstFieldId(formId: string, messageId: string): string {
  const { personId } = senderChoice(viewerName());
  return storedSender() == null && !isViewerLinked()
    ? senderFieldId(formId, nameFieldOf(personId))
    : messageId;
}

export function nameFieldIdIn(form: WrittenForm, formId: string): string {
  return senderFieldId(formId, nameFieldOf(textIn(form, SenderField.PERSON)));
}

export function nameFieldOf(personId: string): SenderField {
  return personId === OTHER_PERSON ? SenderField.OTHER : SenderField.PERSON;
}

export function senderChoice(name: string | null): SenderChoice {
  const person = peopleWithAccess().find((candidate) => candidate.name === name);
  return person == null
    ? { otherName: name ?? '', personId: OTHER_PERSON }
    : { otherName: '', personId: person.id };
}

export function senderFieldId(formId: string, field: SenderField): string {
  return `${formId}-${field}`;
}

export function senderNameIn(form: WrittenForm): string {
  const personId = textIn(form, SenderField.PERSON);
  return personId === OTHER_PERSON
    ? textIn(form, SenderField.OTHER)
    : (findPerson(personId)?.name ?? '');
}

export function storedSender(): string | null {
  const author = isViewerLinked() ? null : storedText(StorageKey.AUTHOR);
  return author?.length === 0 ? null : author;
}

export function viewerName(): string | null {
  const viewer = findPerson(currentViewerId());
  return viewer == null || viewer.isPlaceholder === true ? null : viewer.name;
}

export type SenderChoice = { otherName: string; personId: string };
