import { screen } from '@testing-library/react';
import { expect, onTestFinished, test, vi } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { ViewId, viewState } from '#source/client/app/view-state';
import { startDrawnMessages } from '#source/client/controls/drawn-messages';
import { showHint, showNotice, showToast, startMessages } from '#source/client/controls/messages';
import { elementOf } from '#source/client/page/dom';
import { noticeTexts } from '#source/client/texts/controls-texts';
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
