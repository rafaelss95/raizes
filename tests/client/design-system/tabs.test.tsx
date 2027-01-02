import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { Tabs } from '#source/client/design-system/tabs';

const tabs = [
  { count: 1200, label: 'Lago', value: 'lake' },
  { count: 0, label: 'Rio', value: 'river' },
];

test('marks the chosen tab, counts what each one holds, and tells the choice', () => {
  const onChoose = vi.fn<(value: string) => void>();
  render(<Tabs chosen="lake" label="Water" onChoose={onChoose} tabs={tabs} />);
  expect(screen.getByRole('group', { name: 'Water' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Lago 1.200' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Rio' }));
  expect(onChoose).toHaveBeenCalledExactlyOnceWith('river');
});
