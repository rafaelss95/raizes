import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { AnswerArea } from '#source/client/features/common/answer-area';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { buttonNamed } from '#tests/client/windows/served-screen';

const ANSWER = 'The list';
const FAILURE = 'The list did not load.';
const WAITING = 'Loading the list';
const handleRetry = vi.fn<() => void>();

function area(answer: string | null, failure: string | null): void {
  render(
    <AnswerArea answer={answer} failure={failure} onRetry={handleRetry} waitingText={WAITING}>
      {(text) => text}
    </AnswerArea>,
  );
}

test('says that it is waiting while there is no answer', () => {
  area(null, null);
  expect(screen.getByText(WAITING)).toBeInTheDocument();
  expect(screen.queryByText(ANSWER)).toBeNull();
});

test('shows the answer', () => {
  area(ANSWER, null);
  expect(screen.getByText(ANSWER)).toBeVisible();
  expect(screen.queryByText(WAITING)).toBeNull();
});

test('shows the failure in place of the answer, and asks again', () => {
  area(ANSWER, FAILURE);
  expect(screen.getByText(FAILURE)).toBeVisible();
  expect(screen.queryByText(ANSWER)).toBeNull();
  buttonNamed(loadingTexts.tryAgain).click();
  expect(handleRetry).toHaveBeenCalledOnce();
});
