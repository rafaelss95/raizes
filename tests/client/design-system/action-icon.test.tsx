import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ActionIcon, ActionIconName } from '#source/client/design-system/action-icon';

test('draws a different shape for each name, hidden from who listens', () => {
  const names = Object.values(ActionIconName);
  render(
    names.map((name) => (
      <i data-part={name} key={name}>
        <ActionIcon name={name} />
      </i>
    )),
  );
  const drawings = names.map((name) => screen.getByTestId(name).innerHTML);
  expect(new Set(drawings).size).toBe(names.length);
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
