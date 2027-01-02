import type {
  DocumentLine,
  DocumentPassage,
  DocumentSheet,
  FamilyDocument,
} from '#source/client/family/family-types';
import type { Camera, ScreenSize } from '#source/client/scenes/camera/camera';
import type { CameraLimits } from '#source/client/scenes/camera/camera-gestures';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { fitToScreen, interpolateCamera } from '#source/client/scenes/camera/camera';
import {
  boxOnSheet,
  lineEdgesAt,
  onSheet,
  sheetAt,
} from '#source/client/scenes/documents/sheet-geometry';

export const INK_SHARE = 0.76;
export const INK_START = 0.2;
const LINE_ARRIVAL_SHARE = 0.26;
const MARK_PATTERN = /\|\w+/gu;
const PHONE_WIDTH_IN_PIXELS = 600;
const SECONDS_PER_LETTER = 0.065;

export enum StepKind {
  APPROACH = 'approach',
  ARRIVE = 'arrive',
  LINE = 'line',
  PULL_BACK = 'pullBack',
  TURN = 'turn',
}

export function buildReadingScript(
  { passages, sheets }: FamilyDocument,
  screen: ScreenSize,
): ReadingScript {
  const pageCamera = (index: number): Camera => sheetCamera(sheetAt(sheets, index), screen);
  const homePassageIndex = passages.findIndex(({ sheet }) => sheet === 0);
  const plans: StepPlan[] = [
    { camera: pageCamera(0), kind: StepKind.ARRIVE, passageIndex: homePassageIndex, seconds: 1.5 },
  ];
  let sheetIndex = 0;
  for (const [passageIndex, passage] of passages.entries()) {
    plans.push(
      ...turnPlans(sheetIndex, passage.sheet, { camera: pageCamera(passage.sheet), passageIndex }),
    );
    sheetIndex = passage.sheet;
    const reading = passageReading(passage, sheetAt(sheets, sheetIndex), screen);
    plans.push(...passagePlans(reading, passage, passageIndex));
  }
  plans.push(
    ...turnPlans(sheetIndex, 0, { camera: pageCamera(0), passageIndex: homePassageIndex }),
  );
  const [first] = passages;
  const camera =
    first?.sheet === 0 ? passageCamera(first, sheetAt(sheets, 0), screen) : pageCamera(0);
  plans.push({ camera, kind: StepKind.PULL_BACK, passageIndex: homePassageIndex, seconds: 1.5 });
  return timedScript(plans);
}

export function lineProgress(script: ReadingScript, place: LinePlace, time: number): number {
  const step = lineStep(script, place);
  return step == null ? 0 : clamp((stepShare(step, time) - INK_START) / INK_SHARE);
}

export function lineStep(
  { steps }: ReadingScript,
  { lineIndex, passageIndex }: LinePlace,
): ReadingStep | null {
  return (
    steps.find(({ line }) => line?.passageIndex === passageIndex && line.lineIndex === lineIndex) ??
    null
  );
}

export function passageStart({ steps }: ReadingScript, passageIndex: number): number | null {
  const step = steps.find(
    ({ kind, passageIndex: index }) => index === passageIndex && kind === StepKind.APPROACH,
  );
  return step?.startTime ?? null;
}

export function readLineCount({ steps }: ReadingScript, time: number): number {
  return steps.filter(({ endTime, line }) => line != null && endTime <= time).length;
}

export function sheetCamera(sheet: DocumentSheet, screen: ScreenSize): Camera {
  return fitToScreen(boxOnSheet(sheet, sheet.page), screen, 1.04);
}

export function sheetLimits(sheet: DocumentSheet, screen: ScreenSize): CameraLimits {
  return {
    box: boxOnSheet(sheet, sheet.page),
    maximumWidth: fitToScreen(sheet.page, screen, 1.25).width,
    minimumWidth: 260,
  };
}

export function stepAt({ steps }: ReadingScript, time: number): ReadingStep | null {
  return steps.find((step) => time < step.endTime) ?? steps.at(-1) ?? null;
}

export function stepCamera(step: ReadingStep, time: number): Camera {
  const progress = stepProgress(step, time);
  if (step.line == null) {
    const share = progress / cameraShare(step.kind);
    return interpolateCamera(step.startCamera, step.camera, smoothStep(share));
  }
  const { start } = step.line;
  return progress < LINE_ARRIVAL_SHARE
    ? interpolateCamera(step.startCamera, start, smoothStep(progress / LINE_ARRIVAL_SHARE))
    : interpolateCamera(start, step.camera, (progress - LINE_ARRIVAL_SHARE) / 0.74);
}

export function stepProgress(step: ReadingStep, time: number): number {
  return clamp(stepShare(step, time));
}

function cameraShare(kind: StepKind): number {
  switch (kind) {
    case StepKind.APPROACH:
    case StepKind.ARRIVE:
    case StepKind.LINE:
    case StepKind.PULL_BACK:
      return 1;
    case StepKind.TURN:
      return 0.42;
  }
}

function lineCamera(reading: PassageReading, line: DocumentLine, share: number): Camera {
  const { endX, screen, sheet, startX, width } = reading;
  const halfWidth = width / 2;
  const { 0: lineStartX, 3: lineEndX } = line.box;
  const { bottom, top } = lineEdgesAt(line.box, lineStartX);
  const reached = onSheet(sheet, lineStartX + (lineEndX - lineStartX) * share);
  const margin = width * 0.02;
  const center =
    width >= endX - startX
      ? (startX + endX) / 2
      : clamp(reached, startX + halfWidth - margin, endX - halfWidth + margin);
  const y = (top + bottom) / 2 + ((width * screen.height) / screen.width) * 0.04;
  return onPaper({ width, x: center, y }, sheet, screen);
}

function lineSeconds({ text }: DocumentLine): number {
  return clamp(text.replaceAll(MARK_PATTERN, '').length * SECONDS_PER_LETTER, 1.9, 6);
}

function onPaper(camera: Camera, { page }: DocumentSheet, { height, width }: ScreenSize): Camera {
  const [, startY, , endY] = page;
  const halfHeight = (camera.width * height) / width / 2;
  const gap = (62 * camera.width) / width;
  const highest = startY - gap + halfHeight;
  const lowest = endY + gap * 0.4 - halfHeight;
  return highest < lowest ? { ...camera, y: clamp(camera.y, highest, lowest) } : camera;
}

function passageCamera({ box }: DocumentPassage, sheet: DocumentSheet, screen: ScreenSize): Camera {
  return onPaper(fitToScreen(boxOnSheet(sheet, box), screen, 1.06), sheet, screen);
}

function passageReading(
  passage: DocumentPassage,
  sheet: DocumentSheet,
  screen: ScreenSize,
): PassageReading {
  const [startX, , endX] = boxOnSheet(sheet, passage.box);
  const share = screen.width < PHONE_WIDTH_IN_PIXELS ? 0.62 : 1.06;
  const width = Math.min(passageCamera(passage, sheet, screen).width, (endX - startX) * share);
  return { endX, screen, sheet, startX, width };
}

function passagePlans(
  reading: PassageReading,
  { lines }: DocumentPassage,
  passageIndex: number,
): ReadonlyArray<StepPlan> {
  const plans = lines.map((line, lineIndex) => ({
    camera: lineCamera(reading, line, 1),
    kind: StepKind.LINE,
    line: { lineIndex, passageIndex, start: lineCamera(reading, line, 0) },
    passageIndex,
    seconds: lineSeconds(line),
  }));
  const [first] = plans;
  return first == null
    ? []
    : [{ camera: first.line.start, kind: StepKind.APPROACH, passageIndex, seconds: 1.7 }, ...plans];
}

function stepShare({ endTime, startTime }: ReadingStep, time: number): number {
  return (time - startTime) / (endTime - startTime);
}

function timedScript(plans: ReadonlyArray<StepPlan>): ReadingScript {
  const steps: ReadingStep[] = [];
  const [first] = plans;
  let startCamera = first?.camera ?? { width: 1, x: 0, y: 0 };
  let sheetIndex = 0;
  let total = 0;
  for (const { line = null, seconds, targetSheet = sheetIndex, ...plan } of plans) {
    const { camera } = plan;
    const endTime = total + seconds;
    const start = { sheetIndex, startCamera, startTime: total };
    steps.push({ ...plan, ...start, endTime, line, targetSheet });
    sheetIndex = targetSheet;
    startCamera = camera;
    total = endTime;
  }
  return { steps, total };
}

function turnPlans(from: number, targetSheet: number, target: TurnTarget): ReadonlyArray<StepPlan> {
  return from === targetSheet
    ? []
    : [{ ...target, kind: StepKind.TURN, seconds: 2.3, targetSheet }];
}

export type LinePlace = { lineIndex: number; passageIndex: number };

type PassageReading = {
  endX: number;
  screen: ScreenSize;
  sheet: DocumentSheet;
  startX: number;
  width: number;
};

type ReadLine = { lineIndex: number; passageIndex: number; start: Camera };

export type ReadingScript = { steps: ReadonlyArray<ReadingStep>; total: number };

export type ReadingStep = {
  camera: Camera;
  endTime: number;
  kind: StepKind;
  line: ReadLine | null;
  passageIndex: number;
  sheetIndex: number;
  startCamera: Camera;
  startTime: number;
  targetSheet: number;
};

type StepPlan = {
  camera: Camera;
  kind: StepKind;
  line?: ReadingStep['line'];
  passageIndex: number;
  seconds: number;
  targetSheet?: number;
};

type TurnTarget = { camera: Camera; passageIndex: number };
