export function choicesIn<T extends string>(
  parts: ReadonlyArray<string>,
  all: ReadonlyArray<T>,
): ReadonlyArray<T> | null {
  const chosen = all.filter((choice) => parts.includes(choice));
  return chosen.length === 0 || chosen.length === all.length ? null : chosen;
}

export function isChosen(choices: FilterChoices, values: ReadonlyArray<string>): boolean {
  return choices == null || values.some((value) => choices.includes(value));
}

export type FilterChoices = ReadonlyArray<string> | null;
