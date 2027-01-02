import { fireEvent, screen } from '@testing-library/react';

export async function openList(trigger: HTMLElement): Promise<void> {
  fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
  fireEvent.mouseDown(trigger);
  fireEvent.click(trigger, { detail: 1 });
  await screen.findByRole('listbox');
}

export function listedOptions(): ReadonlyArray<HTMLElement> {
  return screen.getAllByRole('option');
}

export function pressOption(name: OptionName): void {
  const option = screen.getByRole('option', { name });
  fireEvent.pointerDown(option, { isPrimary: true });
  fireEvent.mouseDown(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
}

type OptionName = RegExp | ((name: string) => boolean);
