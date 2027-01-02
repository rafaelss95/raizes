import type { ReactNode } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { Button } from '#source/client/design-system/button';
import { PageWindow } from '#source/client/features/common/page-window';
import { elementOf } from '#source/client/page/dom';
import { registerScreen } from '#source/client/windows/register-screen';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const BUTTON = 'Mar';
const LOWER_TITLE = 'Lago';
const UPPER_TITLE = 'Serra';

function LowerScreen(): ReactNode {
  return (
    <PageWindow title={LOWER_TITLE}>
      <Button onPress={() => showWindow(WindowName.BOOK, '')}>{BUTTON}</Button>
    </PageWindow>
  );
}

function UpperScreen(): ReactNode {
  return <PageWindow title={UPPER_TITLE}>{BUTTON}</PageWindow>;
}

function windowCalled(name: string): HTMLElement {
  return screen.getByRole('dialog', { name });
}

test('returns to what opened the first window when one Escape closes two', async () => {
  showScreenPage();
  await settled(() => registerScreen({ name: WindowName.TOUR, screen: LowerScreen }));
  await settled(() => registerScreen({ name: WindowName.BOOK, screen: UpperScreen }));
  elementOf('menu-button', HTMLElement).focus();
  await settled(() => showWindow(WindowName.TOUR, ''));
  await waitFor(() => expect(windowCalled(LOWER_TITLE)).toHaveFocus());
  const button = screen.getByRole('button', { name: BUTTON });
  button.focus();
  await settled(() => button.click());
  await waitFor(() => expect(windowCalled(UPPER_TITLE)).toHaveFocus());
  await settled(() => {
    fireEvent.keyDown(windowCalled(UPPER_TITLE), { key: 'Escape' });
  });
  expect(openWindows().size).toBe(0);
  await waitFor(() => expect(elementOf('menu-button', HTMLElement)).toHaveFocus());
});
