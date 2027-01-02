import { fireEvent, screen } from '@testing-library/react';
import { commonTexts } from '#source/client/texts/common-texts';

export const closeWays = [
  {
    close: (): void => screen.getByRole('button', { name: commonTexts.close }).click(),
    way: 'its button',
  },
  {
    close: (): void => {
      fireEvent.keyDown(document.body, { key: 'Escape' });
    },
    way: 'Escape',
  },
  { close: (): void => screen.getByRole('dialog').click(), way: 'a press outside' },
] as const;

export function focusedElement(): HTMLElement | null {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}
