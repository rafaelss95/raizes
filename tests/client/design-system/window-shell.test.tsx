import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
import {
  focusWindow,
  rememberScreenOpener,
  returnFocus,
} from '#source/client/windows/window-focus';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const BUTTON = 'Mar';
const OPENER = 'Ilha';
const ROW = 'Praia';
const WINDOW = 'Rio';
const TITLE = 'Lago';
const UPPER_TITLE = 'Serra';

function shown(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

function SamplePage({ hasScreen }: SamplePageProps): ReactNode {
  return (
    <>
      <button type="button">{OPENER}</button>
      {hasScreen ? (
        <div data-element="tour-modal" data-screen>
          <button type="button">{ROW}</button>
        </div>
      ) : null}
      <button type="button">{WINDOW}</button>
    </>
  );
}

function SampleScreen(): ReactNode {
  return (
    <PageWindow title={TITLE}>
      <Button onPress={() => showWindow(WindowName.BOOK, '')}>{BUTTON}</Button>
    </PageWindow>
  );
}

function orderOf(element: HTMLElement): number {
  return Number(element.style.getPropertyValue('--window-order'));
}

function UpperScreen(): ReactNode {
  return <PageWindow title={UPPER_TITLE}>{ROW}</PageWindow>;
}

function windowCalled(name: string): HTMLElement {
  return screen.getByRole('dialog', { name });
}

async function openBoth(): Promise<void> {
  elementOf('menu-button', HTMLElement).focus();
  await settled(() => showWindow(WindowName.TOUR, ''));
  await waitFor(() => expect(windowCalled(TITLE)).toHaveFocus());
  shown(BUTTON).focus();
  await settled(() => shown(BUTTON).click());
  await waitFor(() => expect(windowCalled(UPPER_TITLE)).toHaveFocus());
}

beforeEach(async () => {
  showScreenPage();
  watchWindows(noop);
  await settled(() => registerScreen({ name: WindowName.TOUR, screen: SampleScreen }));
  await settled(() => registerScreen({ name: WindowName.BOOK, screen: UpperScreen }));
});

test('keeps on top the window that opened last', async () => {
  await openBoth();
  expect(orderOf(windowCalled(UPPER_TITLE))).toBeGreaterThan(orderOf(windowCalled(TITLE)));
  await settled(() => closeWindow(WindowName.TOUR));
  await settled(() => showWindow(WindowName.TOUR, ''));
  expect(orderOf(windowCalled(TITLE))).toBeGreaterThan(orderOf(windowCalled(UPPER_TITLE)));
  await settled(() => closeWindow(WindowName.TOUR));
  await settled(() => closeWindow(WindowName.BOOK));
});

test('closes both windows with one Escape and returns to what opened the first', async () => {
  await openBoth();
  await settled(() => {
    fireEvent.keyDown(windowCalled(UPPER_TITLE), { key: 'Escape' });
  });
  expect(openWindows().size).toBe(0);
  await waitFor(() => expect(elementOf('menu-button', HTMLElement)).toHaveFocus());
});

test('returns to what opened a React window that already left the page', () => {
  const { rerender } = render(<SamplePage hasScreen />);
  const windowElement = shown(WINDOW);
  rememberScreenOpener('tour-modal', shown(OPENER));
  shown(ROW).focus();
  focusWindow(windowElement);
  returnFocus(windowElement);
  expect(shown(ROW)).toHaveFocus();
  rerender(<SamplePage hasScreen={false} />);
  returnFocus(windowElement);
  expect(shown(OPENER)).toHaveFocus();
});

type SamplePageProps = { hasScreen: boolean };
