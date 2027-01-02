import { Store } from '#source/client/app/store';

export const discardStore = new Store<(() => void) | null>(null);
const screenForms = new Map<string, () => boolean>();

export function confirmDiscard(form: string, onDiscard: () => void): boolean {
  if (!isChanged(form)) {
    return false;
  }
  if (discardStore.current() == null) {
    discardStore.change(onDiscard);
  }
  return true;
}

export function confirmOpenForms(onDiscard: () => void): void {
  const changedForm = [...screenForms.keys()].find((form) => isChanged(form));
  if (changedForm == null || !confirmDiscard(changedForm, onDiscard)) {
    onDiscard();
  }
}

export function discardForm(): void {
  const discard = discardStore.current();
  discardStore.change(null);
  discard?.();
}

export function keepEditing(): void {
  discardStore.change(null);
}

export function watchScreenForm(form: string, hasChanged: () => boolean): () => void {
  screenForms.set(form, hasChanged);
  return () => {
    screenForms.delete(form);
  };
}

function isChanged(form: string): boolean {
  return screenForms.get(form)?.() === true;
}
