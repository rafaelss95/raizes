import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';

export enum ReadingSpeed {
  DOUBLE = '2',
  HALF = '0.5',
  NORMAL = '1',
}

export const readingSpeeds = [ReadingSpeed.HALF, ReadingSpeed.NORMAL, ReadingSpeed.DOUBLE] as const;

export function chooseSpeed(speed: ReadingSpeed): void {
  storeText(StorageKey.READING_SPEED, speed);
}

export function chosenSpeed(): ReadingSpeed {
  return speedOrNull(storedText(StorageKey.READING_SPEED)) ?? ReadingSpeed.NORMAL;
}

export function speedOrNull(text: unknown): ReadingSpeed | null {
  return readingSpeeds.find((speed) => speed === text) ?? null;
}

export function speedRate(speed: ReadingSpeed): number {
  switch (speed) {
    case ReadingSpeed.DOUBLE:
      return 2;
    case ReadingSpeed.HALF:
      return 0.5;
    case ReadingSpeed.NORMAL:
      return 1;
  }
}
