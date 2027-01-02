import { isHidden } from '#source/client/controls/elements';
import { attachedFileIds } from '#source/client/forms/attached-files';
import { elementOf } from '#source/client/page/dom';
import { syncScrollLock } from '#source/client/windows/scroll-lock';

const screenForms = new Map<string, () => boolean>();
const snapshots = new Map<string, string>();
const pending: PendingDiscard = { discard: null, focused: null };
const valueSuffixes = ['action', 'message', 'person', 'sender', 'sender-other'] as const;

export function confirmDiscard(form: string, onDiscard: () => void): boolean {
  const windowElement = confirmWindow();
  if (!isChanged(form)) {
    return false;
  }
  if (!isHidden(windowElement)) {
    return true;
  }
  pending.discard = onDiscard;
  pending.focused = document.activeElement;
  windowElement.hidden = false;
  elementOf('confirm-keep', HTMLElement).focus({ preventScroll: true });
  syncScrollLock();
  return true;
}

export function confirmOpenForms(onDiscard: () => void): void {
  const changedScreen = [...screenForms.keys()].find((form) => isChanged(form));
  const changedForm =
    changedScreen ??
    [...snapshots.keys()].find((form) => {
      const modal = document.querySelector<HTMLElement>(`[data-element="${form}-modal"]`);
      return modal != null && !isHidden(modal) && isChanged(form);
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
  const windowElement = confirmWindow();
  elementOf('confirm-discard', HTMLElement).addEventListener('click', discardForm);
  elementOf('confirm-keep', HTMLElement).addEventListener('click', keepEditing);
  windowElement.addEventListener('click', (event) => {
    if (event.target === windowElement) {
      keepEditing();
    }
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && !isHidden(windowElement)) {
        event.stopImmediatePropagation();
        keepEditing();
      }
    },
    true,
  );
}

export function watchScreenForm(form: string, hasChanged: () => boolean): () => void {
  screenForms.set(form, hasChanged);
  return () => {
    screenForms.delete(form);
  };
}

function confirmWindow(): HTMLElement {
  return elementOf('confirm-modal', HTMLElement);
}

function discardForm(): void {
  const { discard } = pending;
  confirmWindow().hidden = true;
  pending.discard = null;
  discard?.();
  for (const id of ['suggestion-message', 'hypothesis-message']) {
    elementOf(id, HTMLTextAreaElement).value = '';
  }
  syncScrollLock();
}

function isChanged(form: string): boolean {
  const hasChanged = screenForms.get(form);
  return hasChanged == null
    ? snapshots.has(form) && formValues(form) !== snapshots.get(form)
    : hasChanged();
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
  confirmWindow().hidden = true;
  pending.discard = null;
  if (pending.focused instanceof HTMLElement) {
    pending.focused.focus({ preventScroll: true });
  }
}

type PendingDiscard = { discard: (() => void) | null; focused: Element | null };
