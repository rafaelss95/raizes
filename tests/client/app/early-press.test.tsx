import { screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { repeatEarlyPress } from '#source/client/app/early-press';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { startPageShell } from '#source/client/app/page-shell';
import { leaveRoot } from '#source/client/app/react-root';
import { noop } from '#source/client/design-system/noop';
import { PageIsland } from '#source/client/features/page-shell/page-islands';
import { elementOf } from '#source/client/page/dom';
import { EARLY_PRESS_START } from '#source/client/page/early-press-start';
import { pageBodyHtml } from '#source/client/page/page-body';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const open = vi.fn<() => void>();

await import(`data:text/javascript,${encodeURIComponent(EARLY_PRESS_START)}`);

beforeEach(() => {
  open.mockClear();
  delete document.documentElement.dataset.isWatched;
  registerWindow(WindowName.SEARCH, { close: noop, open });
  showScreenPage();
  document.body.innerHTML = pageBodyHtml({ brandLabel: 'Sample', updateText: '' });
});

async function wake(): Promise<void> {
  await settled(startPageShell);
  document.documentElement.dataset.isWatched = 'true';
  await settled(repeatEarlyPress);
  for (const name of Object.values(PageIsland)) {
    await settled(() => leaveRoot(elementOf(name, HTMLElement)));
  }
}

test('answers, once the page starts, the last button pressed before it', async () => {
  screen.getByRole('button', { name: pageShellTexts.mapView }).click();
  elementOf('search-button', HTMLElement).click();
  expect(open).not.toHaveBeenCalled();
  await wake();
  expect(open).toHaveBeenCalledOnce();
  repeatEarlyPress();
  expect(open).toHaveBeenCalledOnce();
});

test('keeps nothing of a press outside the buttons', async () => {
  elementOf('viewport', HTMLElement).click();
  await wake();
  expect(open).not.toHaveBeenCalled();
});

test('leaves the press aside when a window already covers the page', async () => {
  elementOf('search-button', HTMLElement).click();
  openedWindow(WindowName.ARCHIVE);
  await wake();
  expect(open).not.toHaveBeenCalled();
  closedWindow(WindowName.ARCHIVE);
});

test('leaves to the page itself what is pressed after it starts', () => {
  document.documentElement.dataset.isWatched = 'true';
  elementOf('search-button', HTMLElement).click();
  expect(document.documentElement).not.toHaveAttribute('data-early-press');
});
