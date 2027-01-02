import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import {
  GlossaryArea,
  GlossaryText,
  PlainArea,
} from '#source/client/features/common/glossary-area';
import { glossaryTexts } from '#source/client/texts/glossary-texts';
import { settled } from '#tests/client/windows/screen-page';
import { buttonNamed, buttonsNamed } from '#tests/client/windows/served-screen';

const texts = {
  again: 'Era alferes',
  first: 'O alferes e o alferes das ordenanças',
  other: 'Outro alferes',
};

function wordTexts(): ReadonlyArray<string> {
  return buttonsNamed(/./u).map(({ textContent }) => textContent);
}

test('marks each word once in the whole area', () => {
  render(
    <GlossaryArea>
      <PlainArea>
        <GlossaryText>{texts.other}</GlossaryText>
      </PlainArea>
      <GlossaryText>{texts.first}</GlossaryText>
      <GlossaryText>{texts.again}</GlossaryText>
    </GlossaryArea>,
  );
  expect(wordTexts()).toStrictEqual(['alferes', 'ordenanças']);
  expect(screen.getByText(new RegExp(texts.other, 'u'))).toBeInTheDocument();
});

test('keeps a text outside an area as it is', () => {
  render(<GlossaryText>{texts.again}</GlossaryText>);
  expect(wordTexts()).toStrictEqual([]);
});

test('goes from the note to the word in the glossary', async () => {
  const openGlossary = vi.fn<(wordId?: string) => void>();
  registerPageActions({ openGlossary });
  render(
    <GlossaryArea>
      <GlossaryText>{texts.again}</GlossaryText>
    </GlossaryArea>,
  );
  await settled(() => buttonNamed('alferes').click());
  expect(screen.getByRole('dialog', { name: 'Alferes' })).toBeVisible();
  await settled(() => buttonNamed(glossaryTexts.openGlossary).click());
  expect(openGlossary).toHaveBeenCalledExactlyOnceWith('alferes');
});
