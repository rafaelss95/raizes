import type { ReadingScript } from '#source/client/scenes/documents/reading-script';

export enum ReadingStage {
  FINISHED = 'finished',
  LOADING = 'loading',
  READING = 'reading',
}

export function readingStage(script: ReadingScript | null, elapsed: number): ReadingStage {
  if (script == null) {
    return ReadingStage.LOADING;
  }
  return elapsed >= script.total ? ReadingStage.FINISHED : ReadingStage.READING;
}
