import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { isViewerLinked } from '#source/client/app/start-person';
import { currentViewerId } from '#source/client/app/viewer';
import { closestElement } from '#source/client/controls/elements';
import { enhanceSelect, syncSelects } from '#source/client/controls/select-menu';
import { findPerson } from '#source/client/family/family-store';
import { peopleWithAccess } from '#source/client/family/people-list';
import { elementOf } from '#source/client/page/dom';
import { senderCopy } from '#source/client/texts/forms-texts';

const CHANGE_NAME_SUFFIX = '-change-name';
const LOCKED_CLASS = 'stored';
const OTHER_PERSON = '__other__';

export function chosenSenderName(form: string): string {
  const { other, select } = senderFields(form);
  return select.value === OTHER_PERSON
    ? other.value.trim()
    : (findPerson(select.value)?.name ?? '');
}

export function firstFieldOf(form: string): HTMLElement {
  return storedSender() == null && !isViewerLinked()
    ? nameFieldOf(form)
    : elementOf(`${form}-message`, HTMLElement);
}

export function focusSenderName(form: string): void {
  nameFieldOf(form).focus({ preventScroll: true });
}

export function rememberSender(form: string, author: string): void {
  storeText(StorageKey.AUTHOR, author);
  setUpSender(form);
}

export function setUpSender(form: string): void {
  const stored = storedSender();
  fillSender(form, stored ?? viewerName(), stored != null);
}

export function startSender(): void {
  document.addEventListener('click', (event) => {
    const button = closestElement(event, '.change-name');
    const name = button?.dataset.element ?? '';
    if (name.endsWith(CHANGE_NAME_SUFFIX)) {
      const form = name.replace(CHANGE_NAME_SUFFIX, '');
      fillSender(form, viewerName(), false);
      focusSenderName(form);
    }
  });
}

function buildNameList(form: string): void {
  const select = elementOf(`${form}-sender`, HTMLSelectElement);
  if (select.dataset.isBuilt != null) {
    return;
  }
  const options = peopleWithAccess().map(({ id, name }) => new Option(name, id));
  select.replaceChildren(...options, new Option(senderCopy.otherPerson, OTHER_PERSON));
  select.dataset.isBuilt = 'true';
  select.addEventListener('change', () => {
    showOtherName(form);
    if (select.value === OTHER_PERSON) {
      senderFields(form).other.focus({ preventScroll: true });
    }
  });
  enhanceSelect(select, true);
}

function chooseName(form: string, name: string | null): void {
  const { other, select } = senderFields(form);
  const person = peopleWithAccess().find((candidate) => candidate.name === name);
  other.value = person == null ? (name ?? '') : '';
  select.value = person?.id ?? OTHER_PERSON;
  showOtherName(form);
  syncSelects();
}

function fillSender(form: string, name: string | null, isLocked: boolean): void {
  buildNameList(form);
  chooseName(form, name);
  lockSender(form, isLocked);
  elementOf(`${form}${CHANGE_NAME_SUFFIX}`, HTMLElement).hidden = !isLocked;
}

function lockSender(form: string, isLocked: boolean): void {
  const { button, field, other, otherField } = senderFields(form);
  for (const control of [button, other]) {
    control.toggleAttribute('disabled', isLocked);
    setOrRemove(control, 'aria-description', isLocked);
  }
  for (const area of [field, otherField]) {
    area.classList.toggle(LOCKED_CLASS, isLocked);
    setOrRemove(area, 'data-label', isLocked);
  }
}

function nameFieldOf(form: string): HTMLElement {
  const { button, other, select } = senderFields(form);
  return select.value === OTHER_PERSON ? other : button;
}

function senderFields(form: string): SenderFields {
  const select = elementOf(`${form}-sender`, HTMLSelectElement);
  return {
    button: elementOf(`${form}-sender-button`, HTMLButtonElement),
    field: select.parentElement ?? select,
    other: elementOf(`${form}-sender-other`, HTMLInputElement),
    otherField: elementOf(`${form}-sender-other-field`, HTMLElement),
    select,
  };
}

function setOrRemove(element: HTMLElement, attribute: string, isLocked: boolean): void {
  if (isLocked) {
    element.setAttribute(attribute, senderCopy.lockedName);
  } else {
    element.removeAttribute(attribute);
  }
}

function showOtherName(form: string): void {
  const { otherField, select } = senderFields(form);
  otherField.hidden = select.value !== OTHER_PERSON;
}

function storedSender(): string | null {
  const author = isViewerLinked() ? null : storedText(StorageKey.AUTHOR);
  return author?.length === 0 ? null : author;
}

function viewerName(): string | null {
  const viewer = findPerson(currentViewerId());
  return viewer == null || viewer.isPlaceholder === true ? null : viewer.name;
}

type SenderFields = {
  button: HTMLButtonElement;
  field: HTMLElement;
  other: HTMLInputElement;
  otherField: HTMLElement;
  select: HTMLSelectElement;
};
