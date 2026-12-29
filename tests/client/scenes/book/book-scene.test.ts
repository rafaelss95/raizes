import { expect, test, vi } from 'vitest';
import {
  bookSceneHtml,
  growBook,
  openedBook,
  settledBook,
} from '#source/client/scenes/book/book-scene';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlOf,
  controlsMatching,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';

function growth(): ReadonlyArray<string | undefined> {
  return controlsMatching('.tree-bunch').map(({ dataset }) => dataset.grown);
}

function open(): void {
  openWholePage();
  controlOf('book-tree').innerHTML = bookSceneHtml('Ana & Clara');
}

function turnAt(progress: number, finished: Promise<void> = Promise.resolve()): Turn {
  const turn = {
    cancel: vi.fn<() => void>(),
    effect: {
      getComputedTiming: (): FakeTurnTiming => ({ currentIteration: 2, progress }),
      updateTiming: vi.fn<(timing: object) => void>(),
    },
    finished,
  };
  controlOf('book-leaf').getAnimations.mockReturnValue([turn]);
  return turn;
}

test('grows the leaves with the share', () => {
  open();
  growBook(0);
  expect(new Set(growth())).toStrictEqual(new Set(['false']));
  growBook(1);
  expect(new Set(growth())).toStrictEqual(new Set(['true']));
  expect(controlOf('book-progress').style.transform).toBe('scaleX(1)');
});

test.each([
  { isMotionReduced: false, wait: 4200 },
  { isMotionReduced: true, wait: 0 },
])('waits $wait milliseconds for the book to open', async ({ isMotionReduced, wait }) => {
  showControlsPage({ isMotionReduced });
  const timer = vi.spyOn(globalThis, 'setTimeout');
  const opened = openedBook();
  vi.advanceTimersByTime(wait);
  await opened;
  expect(timer).toHaveBeenCalledWith(expect.any(Function), wait);
});

test('does not wait for a page at rest', async () => {
  open();
  await settledBook();
  const turn = turnAt(0.3);
  await settledBook();
  expect(turn.effect.updateTiming).not.toHaveBeenCalled();
});

test('lets the page that is turning end its turn', async () => {
  open();
  const turn = turnAt(0.8);
  await settledBook();
  expect(turn.effect.updateTiming).toHaveBeenCalledWith({ iterations: 3 });
  expect(turn.cancel).not.toHaveBeenCalled();
});

test('goes on when the window closes during a turn', async () => {
  open();
  const turn = turnAt(0.8, Promise.reject(new DOMException('The page left.', 'AbortError')));
  await settledBook();
  expect(turn.cancel).toHaveBeenCalledOnce();
});

type FakeTurnTiming = { currentIteration: number; progress: number };

type Turn = { cancel: ReturnType<typeof vi.fn<() => void>>; effect: TurnEffect };

type TurnEffect = { updateTiming: ReturnType<typeof vi.fn<(timing: object) => void>> };
