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
import { setFamily } from '#source/client/family/family-store';
import { PageWindow } from '#source/client/features/common/page-window';
import { elementOf } from '#source/client/page/dom';
import { registerScreen } from '#source/client/windows/register-screen';
import { startStartPicker } from '#source/client/windows/start-picker';
import {
  focusWindow,
  rememberScreenOpener,
  returnFocus,
} from '#source/client/windows/window-focus';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';

const OLD_WINDOW = 'start-modal';
const BUTTON = 'Mar';
const LOWER_TITLE = 'Serra';
const OPENER = 'Ilha';
const ROW = 'Praia';
const WINDOW = 'Rio';
const TITLE = 'Lago';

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

function LowerScreen(): ReactNode {
  return <PageWindow title={LOWER_TITLE}>{BUTTON}</PageWindow>;
}

function SampleScreen(): ReactNode {
  return (
    <PageWindow title={TITLE}>
      <Button onPress={() => showWindow(WindowName.VIEW_AS, '')}>{BUTTON}</Button>
    </PageWindow>
  );
}

function orderOf(element: HTMLElement): number {
  return Number(element.style.getPropertyValue('--window-order'));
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
  expect(elementOf(OLD_WINDOW, HTMLElement)).toHaveFocus();
}

function windowOrders(): ReadonlyArray<number> {
  return [TITLE, LOWER_TITLE].map((name) =>
    orderOf(screen.getByRole('dialog', { hidden: true, name })),
  );
}

beforeEach(() => {
  showScreenPage();
  setFamily(sceneFamily);
  watchWindows(noop);
  elementOf(OLD_WINDOW, HTMLElement).tabIndex = -1;
});

test('keeps on top the window that opened last', async () => {
  await settled(() => {
    startScreen();
    registerScreen({ name: WindowName.DATES, screen: LowerScreen });
  });
  await settled(() => showWindow(WindowName.TOUR, ''));
  await settled(() => showWindow(WindowName.DATES, ''));
  expect(windowOrders()).toStrictEqual([0, 1]);
  await settled(() => closeWindow(WindowName.TOUR));
  await settled(() => showWindow(WindowName.TOUR, ''));
  expect(windowOrders()).toStrictEqual([1, 0]);
});

test.each([
  { first: 'the old one', starts: [startStartPicker, startScreen] },
  { first: 'the React one', starts: [startScreen, startStartPicker] },
])('closes both windows with one Escape when $first listens first', async ({ starts }) => {
  for (const start of starts) {
    await settled(start);
  }
  await openBoth();
  await settled(() => {
    fireEvent.keyDown(elementOf(OLD_WINDOW, HTMLElement), { key: 'Escape' });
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
