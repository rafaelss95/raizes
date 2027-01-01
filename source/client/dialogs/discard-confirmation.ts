import { isHidden } from '#source/client/controls/elements';
import { syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { attachedFileIds } from '#source/client/forms/attached-files';
import { elementOf } from '#source/client/page/dom';

const snapshots = new Map<string, string>();
const pending: PendingDiscard = { discard: null, focused: null };
const valueSuffixes = ['action', 'message', 'person', 'sender', 'sender-other'] as const;

export function confirmDiscard(form: string, onDiscard: () => void): boolean {
  const dialog = confirmDialog();
  const snapshot = snapshots.get(form);
  if (snapshot == null || formValues(form) === snapshot) {
    return false;
  }
  if (!isHidden(dialog)) {
    return true;
  }
  pending.discard = onDiscard;
  pending.focused = document.activeElement;
  dialog.hidden = false;
  elementOf('confirm-keep', HTMLElement).focus({ preventScroll: true });
  syncScrollLock();
  return true;
}

export function confirmOpenForms(onDiscard: () => void): void {
  const changedForm = [...snapshots.keys()].find((form) => {
    const modal = document.querySelector<HTMLElement>(`[data-element="${form}-modal"]`);
    return modal != null && !isHidden(modal) && formValues(form) !== snapshots.get(form);
  });
  if (changedForm == null || !confirmDiscard(changedForm, onDiscard)) {
    onDiscard();
  }
}

export function formValues(form: string): string {
  const values = valueSuffixes.map((suffix) => {
    const field = document.querySelector(`[data-element="${form}-${suffix}"]`);
    return isValueField(field) ? field.value : '';
  });
  const container = document.querySelector(`[data-form="${form}"]`);
  const fields = [...(container?.querySelectorAll('input, select, textarea') ?? [])];
  const written = fields.map((field) => {
    const value = isValueField(field) ? field.value : '';
    return field instanceof HTMLInputElement && field.type === 'checkbox' ? field.checked : value;
  });
  return JSON.stringify([values, written, attachedFileIds()].flat());
}

export function rememberFormValues(form: string): void {
  snapshots.set(form, formValues(form));
}

export function startDiscardConfirmation(): void {
  const dialog = confirmDialog();
  elementOf('confirm-discard', HTMLElement).addEventListener('click', discardForm);
  elementOf('confirm-keep', HTMLElement).addEventListener('click', keepEditing);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      keepEditing();
    }
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && !isHidden(dialog)) {
        event.stopImmediatePropagation();
        keepEditing();
      }
    },
    true,
  );
}

function confirmDialog(): HTMLElement {
  return elementOf('confirm-modal', HTMLElement);
}

function discardForm(): void {
  const { discard } = pending;
  confirmDialog().hidden = true;
  pending.discard = null;
  discard?.();
  for (const id of ['suggestion-message', 'hypothesis-message']) {
    elementOf(id, HTMLTextAreaElement).value = '';
  }
  syncScrollLock();
}

function isValueField(
  field: Element | null,
): field is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  return (
    field instanceof HTMLInputElement ||
    field instanceof HTMLSelectElement ||
    field instanceof HTMLTextAreaElement
  );
}

function keepEditing(): void {
  confirmDialog().hidden = true;
  pending.discard = null;
  if (pending.focused instanceof HTMLElement) {
    pending.focused.focus({ preventScroll: true });
  }
}

type PendingDiscard = { discard: (() => void) | null; focused: Element | null };
