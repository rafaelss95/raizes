import type { Family } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';

export function rememberedByFamily<T>(compute: () => T): () => T {
  const values = new WeakMap<Family, Remembered<T>>();
  return () => {
    const current = family();
    const known = values.get(current);
    if (known != null) {
      return known.value;
    }
    const value = compute();
    values.set(current, { value });
    return value;
  };
}

export function rememberedByPerson<T>(compute: (id: string) => T): (id: string) => T {
  const valuesOfFamily = rememberedByFamily(() => new Map<string, Remembered<T>>());
  return (id) => {
    const values = valuesOfFamily();
    const known = values.get(id);
    if (known != null) {
      return known.value;
    }
    const value = compute(id);
    values.set(id, { value });
    return value;
  };
}

type Remembered<T> = { value: T };
