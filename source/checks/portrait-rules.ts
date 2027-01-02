import type { Family } from '#source/client/family/family-types';
import { PortraitKind } from '#source/client/family/portrait';

const PORTRAIT_PATTERN = /^documents\/portrait-\d+\.webp$/u;

export function portraitProblems(
  paths: ReadonlyArray<string>,
  { people }: Family,
): ReadonlyArray<string> {
  const known = new Set(paths);
  return people.flatMap(({ portrait }, index) => {
    if (portrait == null) {
      return [];
    }
    const { address, credit, file, kind } = portrait;
    const place = `The portrait of person ${String(index + 1)} of the family data`;
    const isUnsourced = kind === PortraitKind.IMAGINED && address == null;
    return [
      PORTRAIT_PATTERN.test(file) && known.has(file) ? [] : `${place} has no picture`,
      credit == null ? `${place} does not say where it comes from` : [],
      isUnsourced ? `${place} is imagined and has no address of its source` : [],
    ].flat();
  });
}
