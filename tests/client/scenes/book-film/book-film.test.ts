import { expect, test } from 'vitest';
import type { HeldFrames } from '#tests/client/scenes/fakes/held-frames';
import { elementOf } from '#source/client/page/dom';
import { BookFilm } from '#source/client/scenes/book-film/book-film';
import { blankSheet } from '#source/client/scenes/book-film/sheets';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas, textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import { holdFrames } from '#tests/client/scenes/fakes/held-frames';

const FRAME_IN_MILLISECONDS = 100;
const LONGEST_FILM_IN_FRAMES = 600;
const BLANK = 10;
const MARKUP = `<svg><g id="brand-tree"><g class="trunk"><path d="M1,2L3,4"/></g><g class="foliage">${'<path d="M300,200L340,260"/>'.repeat(6)}</g></g></svg><canvas data-element="book-film"></canvas>`;
const look = {
  names: [
    { name: { givenName: 'Gil', surname: 'Vale' }, timeIndex: 5 },
    { name: { givenName: 'Ana', surname: 'Serra' }, timeIndex: 6 },
  ],
  titleLines: ['The family', 'of Ana'],
};

function drawnCount(): number {
  return FakeCanvas.paintedCanvases().flatMap(({ calls }) => calls).length;
}

function openFilm(isMotionReduced: boolean, isFinished = false): Projector {
  showControlsPage({ isMotionReduced, markup: MARKUP });
  FakeCanvas.forgetPainted();
  const frames = holdFrames();
  const film = new BookFilm(elementOf('book-film', HTMLCanvasElement), { ...look, isFinished });
  return { ...frames, film };
}

function play({ waiting }: Projector, frameCount: number): number {
  for (let frame = 0; frame < frameCount; frame += 1) {
    const run = waiting.shift();
    if (run == null) {
      return frame;
    }
    run(frame * FRAME_IN_MILLISECONDS);
  }
  return frameCount;
}

function writtenTexts(): ReadonlySet<string> {
  return new Set(FakeCanvas.paintedCanvases().flatMap((sheet) => textsOn(sheet)));
}

test('opens the book, shows the names, and ends once the book is ready', async () => {
  const projector = openFilm(false);
  projector.film.tell(0.3);
  play(projector, 100);
  expect(writtenTexts()).toStrictEqual(new Set(['The family', 'of Ana']));
  const ended = projector.film.close();
  expect(play(projector, LONGEST_FILM_IN_FRAMES)).toBeLessThan(LONGEST_FILM_IN_FRAMES);
  expect(writtenTexts()).toContain('Gil');
  expect(writtenTexts()).toContain('Serra');
  await expect(ended).resolves.toBeUndefined();
});

test('rests between two frames so the book keeps being written', () => {
  const { waiting } = openFilm(false);
  waiting.shift()?.(0);
  const first = drawnCount();
  waiting.shift()?.(16);
  expect(drawnCount()).toBe(first);
  waiting.shift()?.(48);
  expect(drawnCount()).toBeGreaterThan(first);
});

test('shows each step at once when the person prefers less motion', async () => {
  const projector = openFilm(true);
  expect(projector.waiting).toHaveLength(0);
  projector.film.tell(0.95);
  expect(writtenTexts()).toContain('Ana');
  await expect(projector.film.close()).resolves.toBeUndefined();
  expect(projector.waiting).toHaveLength(0);
});

test('stops when the window starts over', () => {
  const { cancel, film } = openFilm(false);
  film.stop();
  expect(cancel).toHaveBeenCalledOnce();
});

test('goes on in the canvas of a window that opened again', () => {
  const projector = openFilm(false);
  play(projector, 100);
  const { canvas } = blankSheet({ height: BLANK, width: BLANK });
  projector.film.showOn(canvas);
  const first = drawnCount();
  expect(canvas.width).not.toBe(BLANK);
  projector.film.showOn(canvas);
  expect(drawnCount()).toBe(first);
});

test('shows the closed book at once when it is already written', () => {
  const projector = openFilm(false, true);
  projector.film.tell(1);
  expect(projector.waiting).toHaveLength(0);
  expect(writtenTexts()).toContain('of Ana');
});

type Projected = { film: BookFilm };

type Projector = HeldFrames & Projected;
