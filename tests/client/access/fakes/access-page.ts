import { screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { startAccess } from '#source/client/access/access-window';
import { closeWindow, showWindow, WindowName } from '#source/client/app/open-windows';
import { setFamily } from '#source/client/family/family-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { answered, settled } from '#tests/client/windows/screen-page';
import { serveScreenPage } from '#tests/client/windows/served-screen';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

export function accessWindow(): HTMLElement {
  return screen.getByRole('dialog');
}

export async function choose(label: string, option: RegExp): Promise<void> {
  await openChoices(label);
  await answered(() => pressOption(option));
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
}

export async function openAccess(shown = ''): Promise<void> {
  await answered(() => showWindow(WindowName.ACCESS, shown));
}

export async function openChoices(label: string): Promise<void> {
  const { activeElement } = document;
  await openList(screen.getByRole('combobox', { name: label }));
  await waitFor(() => expect(document.activeElement).not.toBe(activeElement));
}

export function pressRow(name: RegExp): Promise<void> {
  return settled(() => within(accessWindow()).getByRole('button', { name }).click());
}

export function serveFailure(): void {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
}

export async function startAccessPage(): Promise<void> {
  await settled(() => closeWindow(WindowName.ACCESS));
  serveScreenPage(ADMINISTRATOR_EMAIL, memoryStore());
  setFamily(sampleFamily);
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  await settled(startAccess);
}

export function statusText(): string {
  return within(accessWindow()).getByTestId('status').textContent;
}

export function titleText(): string {
  return within(accessWindow()).getByRole('heading', { level: 2 }).textContent;
}
