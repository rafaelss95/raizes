import { fireEvent, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { elementOf } from '#source/client/page/dom';
import { approve } from '#source/client/suggestions/review-flow';
import { loadSuggestions } from '#source/client/suggestions/suggestions-client';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { startEdit } from '#source/client/tree-changes/edit-window';
import { startDiscardConfirmation } from '#source/client/windows/discard-confirmation';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { showTreeScreen } from '#tests/client/tree-changes/fakes/tree-screen';
import { answered } from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, sendSuggestion } from '#tests/support/worker-calls';

const SEND_PATTERN = new RegExp(`^(${treeChangesTexts.add}|${treeChangesTexts.approveAdd})$`, 'u');

export async function approveSuggestion(
  suggestion: object,
  store = memoryStore(),
): Promise<MemoryStore> {
  await sendSuggestion(store, { autor: 'Eva', ...suggestion });
  await startEditScreen(ADMINISTRATOR_EMAIL, store);
  const { suggestions } = await loadSuggestions(true);
  await answered(() => {
    for (const sent of suggestions) {
      approve(sent);
    }
  });
  return store;
}

export async function choose(name: string, text: string): Promise<void> {
  await openList(triggerOf(fieldOf(name).parentElement ?? document.body));
  await answered(() => pressOption(new RegExp(`^${text}`, 'u')));
}

export async function choosePerson(name: RegExp): Promise<void> {
  await openList(triggerOf(screen.getByRole('dialog')));
  await answered(() => pressOption(name));
}

export function editForm(): HTMLFormElement | null {
  return document.forms.namedItem('edit-form');
}

export async function failTwice(): Promise<ReadonlySet<unknown>> {
  const sent: unknown[] = [];
  vi.stubGlobal('fetch', (_path: string, { body }: RequestInit) => {
    sent.push(body);
    return Promise.resolve(
      Response.json({ error: copy.text.failure }, { status: HttpStatus.FAILURE }),
    );
  });
  await send();
  await send();
  return new Set(sent);
}

export function fieldOf(name: string): HTMLInputElement | HTMLTextAreaElement {
  const field = editForm()?.elements.namedItem(name);
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    return field;
  }
  throw new DOMException(name, 'NotFoundError');
}

export async function leaveEdit(): Promise<void> {
  await answered(() => closeWindow(WindowName.EDIT));
  await pressElement('confirm-discard');
}

export async function openEditOf(id: string): Promise<void> {
  await answered(() => pageAction('openEdit')(id));
}

export async function openFirst(id: string, email = ADMINISTRATOR_EMAIL): Promise<MemoryStore> {
  const store = memoryStore();
  await startEditScreen(email, store);
  await openEditOf(id);
  return store;
}

export async function press(name: RegExp | string): Promise<void> {
  await answered(() => screen.getByRole('button', { name }).click());
}

export async function pressElement(name: string): Promise<void> {
  await answered(() => elementOf(name, HTMLElement).click());
}

export async function send(): Promise<void> {
  await press(SEND_PATTERN);
}

export async function startEditScreen(email: string, store: MemoryStore): Promise<void> {
  showTreeScreen(email, store);
  startDiscardConfirmation();
  await answered(startEdit);
}

export function write(name: string, value: string): void {
  fireEvent.change(fieldOf(name), { target: { value } });
}

function triggerOf(holder: HTMLElement): HTMLElement {
  return within(holder).getByRole('combobox', { hidden: true });
}
