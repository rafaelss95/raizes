import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { fireEvent, render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { vi } from 'vitest';

const WINDOW_LABEL = 'Pessoas';

export async function shownAfterEscapes(content: ReactNode, role: string): Promise<Shown> {
  render(
    <Dialog.Root defaultOpen>
      <Dialog.Portal>
        <Dialog.Popup aria-label={WINDOW_LABEL}>{content}</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>,
  );
  const opener = screen.getByRole(role);
  opener.focus();
  fireEvent.mouseDown(opener);
  fireEvent.click(opener, { detail: 1 });
  await vi.waitFor(() => screen.getAllByRole(role, { expanded: true }));
  pressEscape();
  await vi.waitFor(() => screen.getAllByRole(role, { expanded: false }));
  const first = isWindowShown();
  const closed = waitForElementToBeRemoved(() =>
    screen.queryByRole('dialog', { name: WINDOW_LABEL }),
  );
  pressEscape();
  await closed;
  return { first, second: isWindowShown() };
}

function isWindowShown(): boolean {
  return screen.queryByRole('dialog', { name: WINDOW_LABEL }) != null;
}

function pressEscape(): void {
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
}

type Shown = { first: boolean; second: boolean };
