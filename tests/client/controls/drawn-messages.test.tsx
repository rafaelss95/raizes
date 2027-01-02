import { fireEvent, screen } from '@testing-library/react';
import { expect, onTestFinished, test, vi } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { ViewId, viewState } from '#source/client/app/view-state';
import { startDrawnMessages } from '#source/client/controls/drawn-messages';
import { startIconTooltips } from '#source/client/controls/icon-tooltips';
import { showHint, showNotice, showToast, startMessages } from '#source/client/controls/messages';
import { elementOf } from '#source/client/page/dom';
import { fullScreenCopy, noticeTexts } from '#source/client/texts/controls-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

test('keeps every message away until it has something to say', async () => {
  await showMessages();
  for (const name of ['hint', 'notice', 'toast']) {
    expect(screen.getByTestId(name)).not.toHaveAttribute('data-shown');
  }
  expect(screen.queryByTestId('notice-undo')).not.toBeInTheDocument();
});

test('says a notice with the way to undo it', async () => {
  await showMessages();
  const undo = vi.fn<() => void>();
  await settled(() => showNotice('Changed', undo));
  expect(screen.getByTestId('notice')).toHaveAttribute('data-shown');
  expect(screen.getByTestId('notice')).toHaveRole('status');
  expect(screen.getByText('Changed')).toBeInTheDocument();
  await settled(() => screen.getByText(noticeTexts.undo).click());
  expect(undo).toHaveBeenCalledOnce();
  expect(screen.getByTestId('notice')).not.toHaveAttribute('data-shown');
});

test('says a toast that a click takes away', async () => {
  await showMessages();
  await settled(() => showToast('Sent'));
  const toast = screen.getByText('Sent');
  expect(toast).toHaveAttribute('data-shown');
  expect(toast).toHaveRole('status');
  await settled(() => toast.click());
  expect(toast).not.toHaveAttribute('data-shown');
});

test('explains the fan with its own hint', async () => {
  await showMessages();
  viewState.view = ViewId.CANOPY;
  await settled(showHint);
  expect(screen.getByText(viewCopy.treeHint)).toHaveAttribute('data-shown');
  await settled(() => {
    viewState.view = ViewId.FAN;
  });
  expect(screen.getByText(viewCopy.fanHint)).toHaveAttribute('data-shown');
});

test('names an icon while the pointer is over it, and lets Escape reach the page', async () => {
  await showMessages();
  await settled(startIconTooltips);
  const onKey = vi.fn<(isPrevented: boolean) => void>();
  const listener = (event: KeyboardEvent): void => onKey(event.defaultPrevented);
  document.addEventListener('keydown', listener);
  onTestFinished(() => document.removeEventListener('keydown', listener));
  const button = elementOf('reading-full-screen', HTMLElement);
  fireEvent.pointerOver(button, { pointerType: 'mouse' });
  const tooltip = await screen.findByRole('tooltip');
  expect(tooltip).toHaveTextContent(fullScreenCopy.enter);
  fireEvent.keyDown(button, { key: 'Escape' });
  expect(onKey).toHaveBeenCalledExactlyOnceWith(false);
  expect(tooltip).toBeInTheDocument();
  fireEvent.pointerOut(button, { relatedTarget: document.body });
  await vi.waitFor(() => expect(tooltip).not.toBeInTheDocument());
});

test.each([
  { buttonRight: 100, side: 'right', where: 'beside a place' },
  { buttonRight: 1020, side: 'bottom', where: 'below a place at the edge of the screen' },
])('names an icon $where', async ({ buttonRight, side }) => {
  await showMessages();
  await settled(startIconTooltips);
  const button = elementOf('reading-full-screen', HTMLElement);
  button.classList.add('place');
  vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, buttonRight, 0));
  fireEvent.pointerOver(button, { pointerType: 'mouse' });
  const tooltip = await screen.findByRole('tooltip');
  await vi.waitFor(() => expect(tooltip).toHaveAttribute('data-side', side));
});

async function showMessages(): Promise<void> {
  showScreenPage();
  await settled(() => {
    startMessages();
    startDrawnMessages();
  });
  const hint = elementOf('hint', HTMLElement);
  const messages = elementOf('messages', HTMLElement);
  onTestFinished(() =>
    settled(() => {
      leaveRoot(hint);
      leaveRoot(messages);
    }),
  );
}
