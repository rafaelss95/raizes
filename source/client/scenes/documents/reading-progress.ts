import type { LinePlace, ReadingScript } from '#source/client/scenes/documents/reading-script';
import { lineProgress } from '#source/client/scenes/documents/reading-script';

export class ProgressNews {
  #known: ReadingProgress | null = null;
  readonly #onChange: (progress: ReadingProgress) => void;

  constructor(onChange: (progress: ReadingProgress) => void) {
    this.#onChange = onChange;
  }

  forget(): void {
    this.#known = null;
  }

  tell(progress: ReadingProgress): void {
    if (!isSameProgress(this.#known, progress)) {
      this.#known = progress;
      this.#onChange(progress);
    }
  }
}

export function readingProgress(
  script: ReadingScript,
  time: number,
  sheetIndex: number,
): ReadingProgress {
  const shares = linePlaces(script).map((place) => lineProgress(script, place, time));
  const readingIndex = shares.findIndex((share) => share > 0 && share < 1);
  return {
    isFinished: time >= script.total,
    readCount: shares.filter((share) => share > 0).length,
    readingIndex: readingIndex === -1 ? null : readingIndex,
    sheetIndex,
  };
}

function isSameProgress(one: ReadingProgress | null, other: ReadingProgress): boolean {
  return (
    one?.isFinished === other.isFinished &&
    one.readCount === other.readCount &&
    one.readingIndex === other.readingIndex &&
    one.sheetIndex === other.sheetIndex
  );
}

function linePlaces({ steps }: ReadingScript): ReadonlyArray<LinePlace> {
  return steps.flatMap(({ line }) => line ?? []);
}

export type ReadingProgress = {
  isFinished: boolean;
  readCount: number;
  readingIndex: number | null;
  sheetIndex: number;
};
