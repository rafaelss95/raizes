import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { HelpNote } from '#source/client/design-system/help-note';
import { panelCopy } from '#source/client/texts/panel-texts';

const LABEL = 'Alcance';
const EXPLANATION = 'Quem aparece.';

function pressHelp(name: string): HTMLElement {
  const button = screen.getByRole('button', { name: panelCopy.helpWith(name) });
  fireEvent.click(button);
  return button;
}

function renderNotes(): void {
  render(
    <>
      <HelpNote.Button label={LABEL}>{EXPLANATION}</HelpNote.Button>
      <HelpNote.Label label="Ramos">{LABEL}</HelpNote.Label>
    </>,
  );
}

test('opens the EXPLANATION with a press and closes it with another', () => {
  renderNotes();
  const button = pressHelp(LABEL);
  expect(screen.getByRole('dialog', { name: panelCopy.helpWith(LABEL) })).toHaveTextContent(
    EXPLANATION,
  );
  expect(button).toHaveAttribute('aria-expanded', 'true');
  pressHelp(LABEL);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('takes the focus while it is open', async () => {
  renderNotes();
  pressHelp(LABEL);
  const note = await screen.findByRole('dialog');
  await vi.waitFor(() => expect(note).toHaveFocus());
});

test.each([
  { leave: (): boolean => fireEvent.keyDown(document.body, { key: 'Escape' }), name: 'Escape' },
  {
    leave: (): boolean => fireEvent(document, new PopStateEvent('popstate', { bubbles: true })),
    name: 'the page going back',
  },
])('closes with $name', ({ leave }) => {
  renderNotes();
  pressHelp(LABEL);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  leave();
  expect(screen.queryByRole('dialog')).toBeNull();
});
