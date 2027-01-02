import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { HelpLabel } from '#source/client/features/common/help';
import { panelCopy } from '#source/client/texts/panel-texts';

const LABEL = 'Alcance';

test('explains what stands beside it, with a note for each label', () => {
  render(
    <>
      <HelpLabel label={LABEL}>{LABEL}</HelpLabel>
      <HelpLabel label="Ramos" text="Ramos da casa">
        {LABEL}
      </HelpLabel>
    </>,
  );
  expect(screen.getByText('Ramos da casa')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: panelCopy.helpWith('Ramos') }));
  expect(screen.getByRole('dialog', { name: panelCopy.helpWith('Ramos') })).toHaveTextContent(
    LABEL,
  );
});
