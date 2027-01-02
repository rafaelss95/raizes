import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { samples } from '#source/client/scenes/book-preview/samples';
import { sampledBook } from '#source/client/scenes/book/book-pages';
import { bookTexts, enlargeText, samplePlaceText } from '#source/client/texts/book-texts';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { closeBook, openBook } from '#tests/client/support/opened-book';
import { animateScreen } from '#tests/client/support/screen-animations';
import { settled } from '#tests/client/windows/screen-page';

vi.mock(import('#source/client/scenes/book/book-pages'), { spy: true });

const MIDDLE = 3;
const NEAR_COUNT = 3;
const WIDTH_IN_PIXELS = 300;
const scrolled = vi.fn<(options: ScrollToOptions) => void>();

function largePages(): ReadonlyArray<HTMLElement> {
  return screen.getAllByTestId('large-page').filter(({ dataset }) => dataset.ready === 'true');
}

async function openViewer(place: number): Promise<HTMLElement> {
  await openBook();
  await waitFor(() => expect(screen.getByTestId('head-note')).toHaveTextContent(/^\d/u));
  const tile = screen.getAllByTestId('page-tile').at(place);
  expect.assert(tile != null);
  await settled(() => tile.click());
  return tile;
}

function pressKey(key: string): Promise<void> {
  return settled(() => {
    fireEvent.keyDown(document.body, { key });
  });
}

function scrollTo(place: number): Promise<void> {
  const strip = screen.getAllByTestId('page-slide').at(0)?.parentElement;
  expect.assert(strip != null);
  strip.scrollLeft = place * WIDTH_IN_PIXELS;
  return settled(() => {
    fireEvent.scroll(strip);
  });
}

beforeEach(() => {
  scrolled.mockReset();
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH_IN_PIXELS);
  vi.spyOn(Element.prototype, 'scrollTo').mockImplementation((options) => {
    if (typeof options === 'object') {
      scrolled(options);
    }
  });
});

afterEach(closeBook);

test('draws the real page and the ones beside it over the samples', async () => {
  await openViewer(MIDDLE);
  expect(screen.getAllByTestId('page-slide')).toHaveLength(samples.length);
  await waitFor(() => expect(largePages()).toHaveLength(NEAR_COUNT));
  await scrollTo(MIDDLE);
  expect(largePages()).toHaveLength(NEAR_COUNT);
});

test('tells the title and the place of each page and stops at the ends', async () => {
  const [cover] = samples;
  await openViewer(0);
  expect(screen.getByTestId('viewer-title')).toHaveTextContent(cover.title);
  expect(screen.getByTestId('viewer-place')).toHaveTextContent(samplePlaceText(1, samples.length));
  expect(screen.getByRole('button', { name: pageCopy.previousPage })).toBeDisabled();
  await scrollTo(samples.length - 1);
  expect(screen.getByTestId('viewer-title')).toHaveTextContent(bookTexts.index);
  expect(screen.getByRole('button', { name: pageCopy.nextPage })).toBeDisabled();
});

test('turns with the buttons and the arrow keys', async () => {
  await openViewer(MIDDLE);
  await settled(() => screen.getByRole('button', { name: pageCopy.nextPage }).click());
  await pressKey('ArrowRight');
  await settled(() => screen.getByRole('button', { name: pageCopy.previousPage }).click());
  await pressKey('ArrowLeft');
  await pressKey('a');
  const next = { behavior: 'smooth', left: (MIDDLE + 1) * WIDTH_IN_PIXELS };
  const previous = { behavior: 'smooth', left: (MIDDLE - 1) * WIDTH_IN_PIXELS };
  expect(scrolled.mock.calls.flat()).toStrictEqual([next, next, previous, previous]);
});

test('closes only the page with Escape and gives the focus back', async () => {
  const tile = await openViewer(MIDDLE);
  const viewer = screen.getByTestId('page-viewer');
  expect(within(viewer).getByRole('button', { name: pageCopy.close })).toHaveFocus();
  expect(screen.getByTestId('window-body')).toHaveAttribute('inert');
  await pressKey('Escape');
  await waitFor(() => expect(viewer).not.toBeInTheDocument());
  expect(tile).toHaveFocus();
  expect(screen.getByTestId('window-body')).not.toHaveAttribute('inert');
  expect(screen.getByRole('dialog', { name: pageCopy.book })).toBeVisible();
});

test('closes once after many touches while the page flies back', async () => {
  const [, second] = samples;
  await openViewer(1);
  const viewer = screen.getByTestId('page-viewer');
  const animations = animateScreen({ isHeld: true });
  const [slide] = screen.getAllByTestId('page-slide');
  expect.assert(slide != null);
  await settled(() => slide.click());
  await settled(() => slide.click());
  await scrollTo(MIDDLE);
  expect(screen.getByTestId('viewer-title')).toHaveTextContent(second.title);
  expect(animations).toHaveLength([slide, viewer].length);
  await settled(() => {
    for (const animation of animations) {
      animation.finish();
    }
  });
  await waitFor(() => expect(viewer).not.toBeInTheDocument());
});

test('tries again the page that did not open', async () => {
  const [first] = samples;
  await openViewer(0);
  await closeBook();
  vi.mocked(sampledBook).mockRejectedValue(new TypeError('No page.'));
  await openBook();
  await waitFor(() =>
    expect(screen.getByTestId('book-note')).toHaveTextContent(bookTexts.pagesFailure),
  );
  const cover = screen.getByRole('button', { name: enlargeText(first.title) });
  await settled(() => cover.click());
  const [slide] = screen.getAllByTestId('page-slide');
  expect.assert(slide != null);
  await waitFor(() =>
    expect(within(slide).getByTestId('loading')).toHaveAttribute('data-loading', 'failed'),
  );
  vi.mocked(sampledBook).mockRestore();
  await settled(() => within(slide).getByRole('button', { name: loadingTexts.tryAgain }).click());
  await waitFor(() => expect(largePages()).not.toHaveLength(0));
  expect(screen.getByTestId('page-viewer')).toBeVisible();
});
