import type { Family } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';

export function rememberedByFamily<T>(compute: () => T): () => T {
  const values = new WeakMap<Family, Remembered<T>>();
  return () => {
    const known = values.get(family()) ?? { value: compute() };
    values.set(family(), known);
    return known.value;
  };
}

export function rememberedByPerson<T>(compute: (id: string) => T): (id: string) => T {
  const valuesOfFamily = rememberedByFamily(() => new Map<string, Remembered<T>>());
  return (id) => {
    const values = valuesOfFamily();
    const known = values.get(id) ?? { value: compute(id) };
    values.set(id, known);
    return known.value;
  };
}

type Remembered<T> = { value: T };
