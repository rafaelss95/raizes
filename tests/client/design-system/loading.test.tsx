import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { Loading, LoadingPicture, WaitingArea } from '#source/client/design-system/loading';

test('stays out of the way of a screen reader while it has nothing to say', () => {
  render(<Loading />);
  expect(screen.getByTestId('loading')).toHaveAttribute('aria-hidden', 'true');
});

test.each(Object.values(LoadingPicture))('says what loads with the %s picture', (picture) => {
  render(<WaitingArea picture={picture} text="Lago" />);
  expect(screen.getByRole('status')).toHaveTextContent('Lago');
});

test('tells a failure and tries again', () => {
  const onRetry = vi.fn<() => void>();
  render(<WaitingArea failure={{ onRetry, retryLabel: 'Rio', text: 'Lago' }} />);
  expect(screen.getByRole('status')).toHaveTextContent('Lago');
  fireEvent.click(screen.getByRole('button', { name: 'Rio' }));
  expect(onRetry).toHaveBeenCalledOnce();
});
