import { expect, test } from 'vitest';
import type { HeldFrames } from '#tests/client/scenes/fakes/held-frames';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { BookPreview } from '#source/client/scenes/book-preview/book-preview';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookTexts } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas, textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import { holdFrames } from '#tests/client/scenes/fakes/held-frames';

const FRAME_IN_MILLISECONDS = 50;
const LONGEST_TURN_IN_FRAMES = 200;
const everyPart = new Set(Object.values(BookPart));

function openPreview(isMotionReduced = false): Projector {
  openWholePage({ isMotionReduced });
  const frames = holdFrames();
  controlOf('book-choices').innerHTML = '<canvas data-element="book-cover"></canvas>';
  FakeCanvas.forgetPainted();
  const preview = new BookPreview(elementOf('book-cover', HTMLCanvasElement), {
    rootId: 'child',
    titleLines: ['The family', 'of Ana'],
  });
  return { ...frames, preview };
}

function play({ waiting }: Projector): number {
  for (let frame = 0; frame < LONGEST_TURN_IN_FRAMES; frame += 1) {
    const run = waiting.shift();
    if (run == null) {
      return frame;
    }
    run(frame * FRAME_IN_MILLISECONDS);
  }
  return LONGEST_TURN_IN_FRAMES;
}

function writtenTexts(): ReadonlySet<string> {
  return new Set(FakeCanvas.paintedCanvases().flatMap((sheet) => textsOn(sheet)));
}

test('opens at the first part and rests', () => {
  const projector = openPreview();
  projector.preview.show(everyPart);
  expect(play(projector)).toBeLessThan(LONGEST_TURN_IN_FRAMES);
  expect(writtenTexts()).toContain(bookTexts.fanTitle);
  expect(writtenTexts()).not.toContain(bookTexts.documentNow);
});

test('turns to the next part when the open one leaves the book', () => {
  const projector = openPreview();
  projector.preview.show(everyPart);
  play(projector);
  projector.preview.show(new Set([BookPart.DOCUMENTS, BookPart.INDEX]));
  expect(play(projector)).toBeLessThan(LONGEST_TURN_IN_FRAMES);
  expect(writtenTexts()).toContain(bookTexts.documentNow);
  expect(writtenTexts()).not.toContain(bookTexts.life);
});

test('turns back to a part that enters the book', () => {
  const projector = openPreview();
  projector.preview.show(new Set([BookPart.INDEX]));
  play(projector);
  projector.preview.show(new Set([BookPart.INDEX, BookPart.PEOPLE]));
  play(projector);
  expect(writtenTexts()).toContain(bookTexts.life);
  projector.preview.show(new Set([BookPart.PEOPLE]));
  expect(play(projector)).toBeLessThan(LONGEST_TURN_IN_FRAMES);
});

test('tells the start of the story of a branch', () => {
  const projector = openPreview();
  projector.preview.show(new Set([BookPart.STORIES]));
  play(projector);
  expect(writtenTexts()).toContain(storiesTexts.title);
  for (const { name } of family().branches.slice(0, 2)) {
    expect(writtenTexts()).toContain(storiesTexts.branchName(name));
  }
});

test('closes when nothing is left in it', () => {
  const projector = openPreview();
  projector.preview.show(everyPart);
  play(projector);
  projector.preview.show(new Set());
  const frameCount = play(projector);
  expect(frameCount).toBeGreaterThan(1);
  expect(frameCount).toBeLessThan(LONGEST_TURN_IN_FRAMES);
});

test('shows each choice at once when the person prefers less motion', () => {
  const { preview, waiting } = openPreview(true);
  preview.show(new Set([BookPart.DOCUMENTS]));
  expect(writtenTexts()).toContain(bookTexts.documentNow);
  preview.show(new Set());
  expect(waiting).toHaveLength(0);
});

test('stops the motion when another preview takes its place', () => {
  const { cancel, preview } = openPreview();
  preview.stop();
  expect(cancel).not.toHaveBeenCalled();
  preview.show(everyPart);
  preview.stop();
  expect(cancel).toHaveBeenCalledOnce();
});

type Projected = { preview: BookPreview };

type Projector = HeldFrames & Projected;
