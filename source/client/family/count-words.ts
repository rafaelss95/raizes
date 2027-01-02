import { isFemale } from '#source/client/family/relatives';

export function countedWord(
  ids: ReadonlyArray<string>,
  masculine: CountWords,
  feminine: CountWords,
): string {
  const [singular, plural] = ids.every((id) => isFemale(id)) ? feminine : masculine;
  return ids.length === 1 ? singular : plural;
}

export function countWithWord(
  ids: ReadonlyArray<string>,
  masculine: CountWords,
  feminine: CountWords,
): string {
  return `${ids.length} ${countedWord(ids, masculine, feminine)}`;
}

export type CountWords = readonly [singular: string, plural: string];
