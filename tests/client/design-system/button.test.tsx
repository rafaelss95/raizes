import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import {
  Button,
  ButtonKind,
  ButtonLook,
  ButtonRow,
  IconButton,
} from '#source/client/design-system/button';
import { ClipIcon, ForwardIcon, PencilIcon } from '#source/client/design-system/icon';

const NAME = 'Lago';

test.each(Object.values(ButtonLook))('calls its action in the %s look', (look) => {
  const onPress = vi.fn<() => void>();
  render(
    <ButtonRow>
      <Button icon={ClipIcon} look={look} onPress={onPress}>
        {NAME}
      </Button>
    </ButtonRow>,
  );
  fireEvent.click(screen.getByRole('button', { name: NAME }));
  expect(onPress).toHaveBeenCalledOnce();
});

test('sends a form only when it is asked to', () => {
  render(
    <>
      <Button kind={ButtonKind.SUBMIT}>{NAME}</Button>
      <IconButton icon={PencilIcon} label="Rio" />
    </>,
  );
  expect(screen.getByRole('button', { name: NAME })).toHaveAttribute('type', 'submit');
  expect(screen.getByRole('button', { name: 'Rio' })).toHaveAttribute('type', 'button');
});

test('does nothing while it is disabled', () => {
  const onPress = vi.fn<() => void>();
  render(<IconButton icon={ForwardIcon} isDisabled label={NAME} onPress={onPress} />);
  fireEvent.click(screen.getByRole('button', { name: NAME }));
  expect(onPress).not.toHaveBeenCalled();
});
