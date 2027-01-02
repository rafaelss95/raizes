import { expect, test } from 'vitest';
import {
  buildReadingScript,
  lineProgress,
  lineStep,
  stepAt,
  stepCamera,
  StepKind,
  stepProgress,
} from '#source/client/scenes/documents/reading-script';
import { lineEdgesAt, onSheet, sheetAt } from '#source/client/scenes/documents/sheet-geometry';
import { MissingSheetError } from '#source/errors/missing-sheet-error';
import { sampleDocument } from '#tests/support/scene-family';

const screen = { height: 600, width: 1000 } as const;
const secondLine = { lineIndex: 1, passageIndex: 0 } as const;

test('reads the lines of each sheet and comes back to the first one', () => {
  const { steps, total } = buildReadingScript(sampleDocument, screen);
  expect(steps.map(({ kind }) => kind)).toStrictEqual([
    StepKind.ARRIVE,
    StepKind.APPROACH,
    StepKind.LINE,
    StepKind.LINE,
    StepKind.TURN,
    StepKind.APPROACH,
    StepKind.LINE,
    StepKind.TURN,
    StepKind.PULL_BACK,
  ]);
  expect(steps.at(-1)?.endTime).toBe(total);
  expect(steps.at(-1)?.sheetIndex).toBe(0);
});

test('follows a phone line from its start to its end', () => {
  const script = buildReadingScript(sampleDocument, { height: 800, width: 400 });
  const step = lineStep(script, secondLine);
  expect(step?.camera.x).toBeGreaterThan(Number(step?.line?.start.x));
});

test('moves the camera without a jump between the steps', () => {
  const { steps } = buildReadingScript(sampleDocument, screen);
  for (const [index, step] of steps.slice(1).entries()) {
    const before = steps[index]?.camera;
    expect(stepCamera(step, step.startTime).x).toBeCloseTo(Number(before?.x));
    expect(stepCamera(step, step.endTime).x).toBeCloseTo(step.camera.x);
  }
});

test('tells how much of a line is read', () => {
  const script = buildReadingScript(sampleDocument, screen);
  const step = lineStep(script, secondLine);
  expect(lineProgress(script, secondLine, 0)).toBe(0);
  expect(lineProgress(script, secondLine, Number(step?.endTime))).toBe(1);
  expect(lineProgress(script, { lineIndex: 9, passageIndex: 9 }, 5)).toBe(0);
});

test('finds the step of each moment', () => {
  const script = buildReadingScript(sampleDocument, screen);
  const first = stepAt(script, 0);
  expect(first?.kind).toBe(StepKind.ARRIVE);
  expect(stepAt(script, script.total + 5)?.kind).toBe(StepKind.PULL_BACK);
  expect(stepAt({ steps: [], total: 0 }, 0)).toBeNull();
});

test('measures the progress of a step', () => {
  const [first] = buildReadingScript(sampleDocument, screen).steps;
  expect.assert(first != null);
  expect(stepProgress(first, 0.75)).toBe(0.5);
});

test('shows only the page of a document without passages', () => {
  const { steps } = buildReadingScript({ ...sampleDocument, passages: [] }, screen);
  expect(steps.map(({ kind }) => kind)).toStrictEqual([StepKind.ARRIVE, StepKind.PULL_BACK]);
});

test('ends on the whole first page when the reading starts on another sheet', () => {
  const passages = sampleDocument.passages.slice(1);
  const { steps } = buildReadingScript({ ...sampleDocument, passages }, screen);
  const [first] = steps;
  expect(steps.at(-1)?.camera).toStrictEqual(first?.camera);
});

test('places a slanted line on its sheet', () => {
  expect(lineEdgesAt([0, 10, 20, 100, 30, 40], 50)).toStrictEqual({ bottom: 30, top: 20 });
  const { sheets } = sampleDocument;
  expect(onSheet(sheetAt(sheets, 1), 5)).toBe(1005);
  expect(() => sheetAt(sheets, 7)).toThrow(MissingSheetError);
});
