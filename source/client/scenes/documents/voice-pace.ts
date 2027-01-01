import type { TextPlace } from '#source/client/family/family-types';
import type { ReadingScript, ReadingStep } from '#source/client/scenes/documents/reading-script';
import { clamp } from '#source/client/motion/easing';
import { isMarkedLine } from '#source/client/scenes/documents/place-mark';
import { INK_SHARE, INK_START } from '#source/client/scenes/documents/reading-script';

const FASTEST_RATE = 4;

export function rateToVoice(time: number, { from, to }: VoiceSpan): number {
  const distance = clamp(time, from, to) - time;
  return clamp(1 + 2 * distance, 0, FASTEST_RATE);
}

export function voiceSpan(
  { steps }: ReadingScript,
  { places, spokenShare }: VoicePlace,
): VoiceSpan | null {
  const spoken = steps.filter(
    ({ line }) => line != null && isMarkedLine(places, line.passageIndex, line.lineIndex),
  );
  const [first] = spoken;
  const last = spoken.at(-1);
  if (first == null || last == null) {
    return null;
  }
  if (spokenShare == null) {
    return { from: first.startTime, to: last.endTime };
  }
  const time = spokenTime(spoken, spokenShare) ?? last.endTime;
  return { from: time, to: time };
}

function secondsOf({ endTime, startTime }: ReadingStep): number {
  return endTime - startTime;
}

function spokenTime(steps: ReadonlyArray<ReadingStep>, share: number): number | null {
  let remaining = 0;
  for (const step of steps) {
    remaining += secondsOf(step) * share;
  }
  for (const step of steps) {
    const seconds = secondsOf(step);
    if (remaining <= seconds) {
      return step.startTime + seconds * INK_START + remaining * INK_SHARE;
    }
    remaining -= seconds;
  }
  return null;
}

export type VoicePlace = { places: ReadonlyArray<TextPlace>; spokenShare: number | null };

export type VoiceSpan = { from: number; to: number };
