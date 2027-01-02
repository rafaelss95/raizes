import type { BoundFunctions, queries } from '@testing-library/react';
import { screen, within } from '@testing-library/react';
import { readButtonText } from '#source/client/texts/notifications-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { answered } from '#tests/client/windows/screen-page';

export function bell(): HTMLElement {
  return screen.getByRole('button', { name: /^Notificações/u });
}

export function markButton(title: string, isRead = false): HTMLElement {
  return screen.getByRole('button', { name: readButtonText(isRead, title) });
}

export function panel(): BoundFunctions<typeof queries> {
  return within(screen.getByRole('dialog', { name: pageShellTexts.notifications }));
}

export async function press(name: string): Promise<void> {
  await answered(() => panel().getByRole('button', { name }).click());
}

export function unreadTitles(): ReadonlyArray<string> {
  const prefix = readButtonText(false, '');
  return panel()
    .queryAllByRole('button', { name: new RegExp(`^${prefix}`, 'u') })
    .map((button) => (button.getAttribute('aria-label') ?? '').slice(prefix.length));
}
