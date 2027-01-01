import { expect, test } from 'vitest';
import {
  LoadingDrawing,
  loadingHtml,
  loadingOf,
  LoadingState,
  setLoadingState,
} from '#source/client/dialogs/loading';
import { elementOf } from '#source/client/page/dom';
import { MissingElementError } from '#source/errors/missing-element-error';
import { controlLike, showControlsPage } from '#tests/client/controls/fakes/controls-page';

function show(markup: string): HTMLElement {
  showControlsPage({ markup: `<div data-element="area">${markup}</div>` });
  return elementOf('area', HTMLElement);
}

test('shows the state on the block', () => {
  const area = show(loadingHtml({ drawing: LoadingDrawing.BRANCH, text: 'Wait <now>' }));
  const loading = loadingOf(area);
  expect(loading.dataset.loading).toBe(LoadingState.LOADING);
  setLoadingState(loading, LoadingState.FAILED);
  expect(controlLike({ part: 'loading' }).dataset.loading).toBe(LoadingState.FAILED);
});

test('tells the reader only when it has words', () => {
  const quiet = loadingHtml({ drawing: LoadingDrawing.PAPER });
  const loud = loadingHtml({ drawing: LoadingDrawing.PAPER, failure: 'It failed.' });
  show(quiet);
  expect(controlLike({ part: 'loading' }).getAttribute('aria-hidden')).toBe('true');
  expect(quiet).not.toContain('data-retry');
  expect(loud).toContain('role="status"');
  expect(loud).toContain('data-retry');
});

test('fails where there is no loading', () => {
  expect(() => loadingOf(show(''))).toThrow(MissingElementError);
});
