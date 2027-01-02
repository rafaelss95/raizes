import { screen, within } from '@testing-library/react';
import { onTestFinished } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { elementOf } from '#source/client/page/dom';
import { keepEditing } from '#source/client/windows/discard-confirmation';
import { answered, settled } from '#tests/client/windows/screen-page';

export async function answerQuestion(name: string): Promise<void> {
  for (const question of screen.queryAllByRole('alertdialog')) {
    await answered(() => within(question).getByRole('button', { name }).click());
  }
}

export function leaveQuestion(): void {
  const place = elementOf('discard', HTMLElement);
  onTestFinished(() =>
    settled(() => {
      keepEditing();
      leaveRoot(place);
    }),
  );
}
