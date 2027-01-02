import { normalizedText } from '#source/client/family/names';

export function matchingOptions<T extends SearchedOption>(
  options: ReadonlyArray<T>,
  searchText: string,
): ReadonlyArray<T> {
  const wanted = normalizedText(searchText);
  return options.filter(({ otherNames = [], text }) =>
    normalizedText([text, otherNames].flat().join(' ')).includes(wanted),
  );
}

type SearchedOption = { otherNames?: ReadonlyArray<string>; text: string };
