import type { ReactNode } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import {
  closeWindow,
  openWindows,
  showWindow,
  watchWindows,
  WindowName,
} from '#source/client/app/open-windows';
import { Button } from '#source/client/design-system/button';
import { noop } from '#source/client/design-system/noop';
import { PageWindow } from '#source/client/features/common/page-window';
import { elementOf } from '#source/client/page/dom';
import { registerScreen } from '#source/client/windows/register-screen';
import { showSheet, startSheet } from '#source/client/windows/sheet';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const sheet = { element: 'questions-modal', name: WindowName.QUESTIONS };
const BUTTON = 'Mar';
const TITLE = 'Lago';

function SampleScreen(): ReactNode {
  return (
    <PageWindow title={TITLE}>
      <Button onPress={() => showSheet(sheet)}>{BUTTON}</Button>
    </PageWindow>
  );
}

function orderOf(element: HTMLElement): number {
  return Number(element.style.getPropertyValue('--window-order'));
}

function startOldWindow(): void {
  startSheet(sheet, () => showSheet(sheet));
}

function startScreen(): void {
  registerScreen({ name: WindowName.TOUR, screen: SampleScreen });
}

async function openBoth(): Promise<void> {
  elementOf('menu-button', HTMLElement).focus();
  await settled(() => showWindow(WindowName.TOUR, ''));
  const button = screen.getByRole('button', { name: BUTTON });
  await waitFor(() => expect(screen.getByRole('dialog', { name: TITLE })).toHaveFocus());
  button.focus();
  await settled(() => button.click());
  expect(elementOf(sheet.element, HTMLElement)).toHaveFocus();
}

beforeEach(() => {
  showScreenPage();
  watchWindows(noop);
  elementOf(sheet.element, HTMLElement).tabIndex = -1;
});

test('keeps on top the window that opened last, whoever draws it', async () => {
  await settled(startScreen);
  startOldWindow();
  const oldWindow = elementOf(sheet.element, HTMLElement);
  await openBoth();
  expect(orderOf(oldWindow)).toBeGreaterThan(orderOf(screen.getByRole('dialog', { name: TITLE })));
  await settled(() => closeWindow(WindowName.TOUR));
  await settled(() => showWindow(WindowName.TOUR, ''));
  expect(orderOf(screen.getByRole('dialog', { name: TITLE }))).toBeGreaterThan(orderOf(oldWindow));
});

test.each([
  { first: 'the old one', starts: [startOldWindow, startScreen] },
  { first: 'the React one', starts: [startScreen, startOldWindow] },
])('closes both windows with one Escape when $first listens first', async ({ starts }) => {
  for (const start of starts) {
    await settled(start);
  }
  await openBoth();
  await settled(() => {
    fireEvent.keyDown(elementOf(sheet.element, HTMLElement), { key: 'Escape' });
  });
  expect(openWindows().size).toBe(0);
  await waitFor(() => expect(elementOf('menu-button', HTMLElement)).toHaveFocus());
});
