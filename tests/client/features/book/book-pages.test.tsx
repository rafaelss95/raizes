import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { samples } from '#source/client/scenes/book-preview/samples';
import { createdBook, sampledBook } from '#source/client/scenes/book/book-pages';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookTexts, enlargeText, openAgainText } from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { closeBook, openBook, press } from '#tests/client/support/opened-book';
import { animateScreen } from '#tests/client/support/screen-animations';
import { settled } from '#tests/client/windows/screen-page';

vi.mock(import('#source/client/scenes/book/book-pages'), { spy: true });

function statesOf(elements: ReadonlyArray<HTMLElement>): ReadonlySet<string | undefined> {
  const loadings = elements.map((tile) => within(tile).getByTestId('loading'));
  return new Set(loadings.map((loading) => loading.dataset.loading));
}

function tiles(): ReadonlyArray<HTMLElement> {
  return screen.getAllByTestId('page-tile');
}

function tilesOf(part: BookPart): ReadonlyArray<HTMLElement> {
  return tiles().filter((_tile, index) => samples[index]?.part === part);
}

async function turnPeople(): Promise<void> {
  await settled(() => screen.getByRole('checkbox', { name: bookTexts.people }).click());
}

afterEach(closeBook);

test('puts every page in its place without motion and draws it', async () => {
  await openBook();
  const animations = animateScreen({ isHeld: true });
  expect(tiles()).toHaveLength(samples.length);
  await waitFor(() => expect(statesOf(tiles())).toStrictEqual(new Set(['ready'])));
  expect(animations).toHaveLength(0);
  const labels = screen.getAllByTestId('part-label');
  expect(new Set(labels.map(({ dataset }) => dataset.shown))).toStrictEqual(new Set(['true']));
});

test('takes the pages of a part to its row and brings them back', async () => {
  await openBook();
  const before = tiles().map(({ style }) => style.transform);
  await turnPeople();
  for (const tile of tilesOf(BookPart.PEOPLE)) {
    expect(tile.style.transform).toContain('scale(0.125)');
    expect(tile).toBeDisabled();
  }
  await turnPeople();
  expect(tiles().map(({ style }) => style.transform)).toStrictEqual(before);
  expect(tilesOf(BookPart.PEOPLE).at(0)).toBeEnabled();
});

test('covers the gathered pages and frees them when the book fails', async () => {
  vi.mocked(createdBook).mockReset().mockRejectedValue(new TypeError('No canvas.'));
  await openBook();
  await turnPeople();
  const before = tiles().map(({ style }) => style.transform);
  const animations = animateScreen({ isHeld: true });
  await press(pageCopy.createBook);
  const gathering = animations.length;
  expect(gathering).toBe(samples.length - tilesOf(BookPart.PEOPLE).length);
  expect(tilesOf(BookPart.PEOPLE).at(0)).toHaveAttribute('data-left', 'true');
  expect(screen.queryByTestId('page-cover')).toBeNull();
  await settled(() => {
    for (const animation of animations) {
      animation.finish();
    }
  });
  await expect(screen.findByTestId('page-cover')).resolves.toBeInTheDocument();
  await settled(() => {
    for (const animation of animations.slice(gathering)) {
      animation.finish();
    }
  });
  await waitFor(() => expect(screen.getByTestId('book-note')).toHaveTextContent(bookTexts.failure));
  expect(screen.queryByTestId('page-cover')).toBeNull();
  expect(tiles().map(({ style }) => style.transform)).toStrictEqual(before);
});

test('tries again with a touch the pages that did not load', async () => {
  vi.mocked(sampledBook).mockRejectedValueOnce(new TypeError('No page.'));
  await openBook();
  const name = openAgainText(bookTexts.index);
  const last = await screen.findByRole('button', { name });
  expect(screen.queryByTestId('page-viewer')).toBeNull();
  await settled(() => last.click());
  await screen.findByRole('button', { name: enlargeText(bookTexts.index) });
  await waitFor(() => expect(statesOf(tiles())).toStrictEqual(new Set(['ready'])));
  expect(screen.queryByTestId('page-viewer')).toBeNull();
});
