import { screen } from '@testing-library/react';
import { expect } from 'vitest';

export function pageButton(): HTMLElement {
  const [button] = screen.getAllByRole('button', { hidden: true });
  expect.assert(button != null);
  return button;
}
