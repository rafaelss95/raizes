export function preparationSteps<T>(
  items: ReadonlyArray<T>,
  prepare: (item: T) => unknown,
): ReadonlyArray<PreparationStep> {
  return items.map((item) => (): unknown => prepare(item));
}

export type PreparationStep = () => unknown;
