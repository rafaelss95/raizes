import { isHidden } from '#source/client/controls/elements';
import { syncScrollLock } from '#source/client/dialogs/scroll-lock';
import { attachedFileNames } from '#source/client/forms/attachments';
import { elementOf } from '#source/client/page/dom';

const snapshots = new Map<string, string>();
const pending: PendingDiscard = { discard: null, focused: null };
const valueSuffixes = ['action', 'message', 'person', 'sender', 'sender-other'] as const;

export function confirmDiscard(form: string, onDiscard: () => void): boolean {
  const dialog = confirmDialog();
  const snapshot = snapshots.get(form);
  if (!isHidden(dialog)) {
    return true;
  }
  if (snapshot == null || formValues(form) === snapshot) {
    return false;
  }
  pending.discard = onDiscard;
  pending.focused = document.activeElement;
  dialog.hidden = false;
  elementOf('confirm-keep', HTMLElement).focus({ preventScroll: true });
  syncScrollLock();
  return true;
}

export function formValues(form: string): string {
  const values = valueSuffixes.map((suffix) => {
    const field = document.querySelector(`[data-element="${form}-${suffix}"]`);
    return isValueField(field) ? field.value : '';
  });
  return JSON.stringify([...values, attachedFileNames()]);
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
