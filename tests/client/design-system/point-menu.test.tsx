import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { PersonAction } from '#source/client/context-menu/person-action';
import { ActionIconName } from '#source/client/design-system/action-icon';
import { PointMenu } from '#source/client/design-system/point-menu';
import { actionText, contextMenuCopy } from '#source/client/texts/context-menu-texts';
import { placeAt } from '#tests/client/scenes/fakes/place';

const point = placeAt(1, 1);
const { linkCopied } = contextMenuCopy;
const DETAIL = actionText(PersonAction.PERSON, linkCopied);
const TITLE = actionText(PersonAction.DOSSIER, linkCopied);

function SampleMenu(props: SampleMenuProps): ReactNode {
  return (
    <PointMenu.Root
      detail={DETAIL}
      isOpen={props.isOpen}
      onClose={props.onClose ?? vi.fn<() => void>()}
      point={point}
      title={TITLE}
    >
      <PointMenu.Action icon={ActionIconName.LINK} onClick={props.onAction ?? vi.fn<() => void>()}>
        {linkCopied}
      </PointMenu.Action>
    </PointMenu.Root>
  );
}

test('shows nothing while closed', () => {
  render(<SampleMenu isOpen={false} />);
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('names the menu and shows its two lines', () => {
  render(<SampleMenu isOpen />);
  const menu = screen.getByRole('menu', { name: TITLE });
  expect(menu).toHaveTextContent([TITLE, DETAIL, linkCopied].join(''));
  expect(menu).toHaveAttribute('data-scroll-area');
});

test('answers the chosen action and asks to close', () => {
  const onAction = vi.fn<() => void>();
  const onClose = vi.fn<() => void>();
  render(<SampleMenu isOpen onAction={onAction} onClose={onClose} />);
  fireEvent.click(screen.getByRole('menuitem', { name: linkCopied }));
  expect(onAction).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test.each(['Escape', 'Tab'])('asks to close with %s, before the page behind it', (key) => {
  const onClose = vi.fn<() => void>();
  const onPageKey = vi.fn<() => void>();
  document.addEventListener('keydown', onPageKey, true);
  const { rerender } = render(<SampleMenu isOpen onClose={onClose} />);
  fireEvent.keyDown(screen.getByRole('menu'), { key });
  expect(onClose).toHaveBeenCalledOnce();
  expect(onPageKey).not.toHaveBeenCalled();
  rerender(<SampleMenu isOpen={false} onClose={onClose} />);
  fireEvent.keyDown(document.body, { key });
  expect(onClose).toHaveBeenCalledOnce();
  expect(onPageKey).toHaveBeenCalledOnce();
  document.removeEventListener('keydown', onPageKey, true);
});

test('keeps the arrow keys from the page behind it', () => {
  const onPageKey = vi.fn<() => void>();
  document.addEventListener('keydown', onPageKey);
  render(<SampleMenu isOpen />);
  fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
  expect(onPageKey).not.toHaveBeenCalled();
  document.removeEventListener('keydown', onPageKey);
});

type SampleMenuProps = { isOpen: boolean; onAction?: () => void; onClose?: () => void };
