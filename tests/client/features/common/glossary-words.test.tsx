import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { GlossaryWords } from '#source/client/features/common/glossary-words';
import { glossaryPieces } from '#source/client/glossary/glossary-pieces';
import { glossaryTexts } from '#source/client/texts/glossary-texts';

const TEXT = 'O alferes e o alferes das ordenanças';

test('explains a word where it is and goes from the note to the glossary', () => {
  const openGlossary = vi.fn<(wordId?: string) => void>();
  registerPageActions({ openGlossary });
  const pieces = glossaryPieces([[TEXT]])
    .flat()
    .flat();
  render(
    <p data-part="text">
      <GlossaryWords pieces={pieces} />
    </p>,
  );
  expect(screen.getByTestId('text')).toHaveTextContent(TEXT);
  expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toStrictEqual([
    'alferes',
    'ordenanças',
  ]);
  fireEvent.click(screen.getByRole('button', { name: 'alferes' }));
  expect(screen.getByRole('dialog', { name: 'Alferes' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: glossaryTexts.openGlossary }));
  expect(openGlossary).toHaveBeenCalledExactlyOnceWith('alferes');
  expect(screen.queryByRole('dialog')).toBeNull();
});
